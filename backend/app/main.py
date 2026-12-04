from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

from .config import get_settings
from .database import Base, SessionLocal, engine, get_db
from .models import (
    Achievement,
    Challenge,
    ChallengeAttempt,
    Mission,
    MissionProgress,
    PlayerAchievement,
    PlayerProfile,
    SavedReport,
    SimulatedNetwork,
    TerminalHistory,
    TerminalSession,
    User,
)
from .schemas import (
    AchievementOut,
    AttemptIn,
    AttemptOut,
    ChallengeOut,
    HealthOut,
    HistoryIn,
    HistoryOut,
    LeaderboardRow,
    LoginIn,
    MeOut,
    MissionOut,
    MissionProgressIn,
    MissionProgressOut,
    NetworkOut,
    ProfileOut,
    ProgressIn,
    RegisterIn,
    ReportIn,
    ReportOut,
    TerminalSessionIn,
    TerminalSessionOut,
    TokenOut,
    UserOut,
)
from .security import create_access_token, decode_access_token, hash_password, verify_password
from .seed import seed_database

settings = get_settings()
bearer = HTTPBearer(auto_error=False)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title="Hacker.exe API",
    version="1.0.0",
    description="Optional persistence and progression API for the Hacker.exe simulation. All data is fictional.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:8080", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    subject = decode_access_token(credentials.credentials)
    if not subject or not subject.isdigit():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    user = db.get(User, int(subject))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown operator")
    return user


def profile_for(db: Session, user: User) -> PlayerProfile:
    profile = db.query(PlayerProfile).filter(PlayerProfile.user_id == user.id).one_or_none()
    if profile is None:
        profile = PlayerProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@app.get("/api/health", response_model=HealthOut)
def health() -> HealthOut:
    return HealthOut(status="ok", environment=settings.environment)


@app.post("/api/auth/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    if db.query(User).filter(User.handle == payload.handle).first():
        raise HTTPException(status_code=409, detail="Handle already taken")

    user = User(
        handle=payload.handle,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    db.add(PlayerProfile(user_id=user.id))
    db.commit()
    return TokenOut(access_token=create_access_token(str(user.id)))


@app.post("/api/auth/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    user = db.query(User).filter(User.email == payload.email).one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return TokenOut(access_token=create_access_token(str(user.id)))


@app.get("/api/me", response_model=MeOut)
def me(user: User = Depends(current_user), db: Session = Depends(get_db)) -> MeOut:
    profile = profile_for(db, user)
    achievement_ids = [
        row.achievement_id
        for row in db.query(PlayerAchievement).filter(PlayerAchievement.user_id == user.id).all()
    ]
    return MeOut(
        user=UserOut.model_validate(user),
        profile=ProfileOut.model_validate(profile),
        achievements=achievement_ids,
    )


@app.put("/api/progress", response_model=MeOut)
def save_progress(
    payload: ProgressIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeOut:
    profile = profile_for(db, user)
    profile.xp = payload.xp
    profile.facts = payload.facts
    profile.solved_puzzles = payload.solved_puzzles
    profile.missions = payload.missions
    profile.settings = payload.settings

    known = {
        achievement.id
        for achievement in db.query(Achievement).filter(Achievement.id.in_(payload.achievements)).all()
    }
    existing = {
        row.achievement_id
        for row in db.query(PlayerAchievement).filter(PlayerAchievement.user_id == user.id).all()
    }
    for achievement_id in known - existing:
        db.add(PlayerAchievement(user_id=user.id, achievement_id=achievement_id))

    db.commit()
    return me(user=user, db=db)


@app.get("/api/missions", response_model=list[MissionOut])
def list_missions(db: Session = Depends(get_db)) -> list[Mission]:
    return db.query(Mission).order_by(Mission.order_index).all()


@app.get("/api/missions/progress", response_model=list[MissionProgressOut])
def list_mission_progress(
    user: User = Depends(current_user), db: Session = Depends(get_db)
) -> list[MissionProgress]:
    return db.query(MissionProgress).filter(MissionProgress.user_id == user.id).all()


@app.put("/api/missions/{mission_id}/progress", response_model=MissionProgressOut)
def save_mission_progress(
    mission_id: str,
    payload: MissionProgressIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MissionProgress:
    if db.get(Mission, mission_id) is None:
        raise HTTPException(status_code=404, detail="Unknown mission")

    record = (
        db.query(MissionProgress)
        .filter(MissionProgress.user_id == user.id, MissionProgress.mission_id == mission_id)
        .one_or_none()
    )
    if record is None:
        record = MissionProgress(user_id=user.id, mission_id=mission_id)
        db.add(record)
    record.status = payload.status
    record.objectives_completed = payload.objectives_completed
    if payload.completed and record.completed_at is None:
        record.completed_at = datetime.now(timezone.utc)
    if not payload.completed:
        record.completed_at = None
    db.commit()
    db.refresh(record)
    return record


@app.get("/api/terminal/sessions", response_model=list[TerminalSessionOut])
def list_sessions(
    user: User = Depends(current_user), db: Session = Depends(get_db)
) -> list[TerminalSession]:
    return (
        db.query(TerminalSession)
        .filter(TerminalSession.user_id == user.id)
        .order_by(TerminalSession.created_at.desc())
        .all()
    )


@app.post("/api/terminal/sessions", response_model=TerminalSessionOut, status_code=201)
def create_session(
    payload: TerminalSessionIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> TerminalSession:
    session = TerminalSession(user_id=user.id, name=payload.name)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@app.get("/api/terminal/sessions/{session_id}/history", response_model=list[HistoryOut])
def get_history(
    session_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> list[TerminalHistory]:
    session = db.get(TerminalSession, session_id)
    if session is None or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return (
        db.query(TerminalHistory)
        .filter(TerminalHistory.session_id == session_id)
        .order_by(TerminalHistory.created_at)
        .all()
    )


@app.post("/api/terminal/sessions/{session_id}/history", response_model=HistoryOut, status_code=201)
def add_history(
    session_id: int,
    payload: HistoryIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> TerminalHistory:
    session = db.get(TerminalSession, session_id)
    if session is None or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    record = TerminalHistory(session_id=session_id, command=payload.command, output=payload.output)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get("/api/achievements", response_model=list[AchievementOut])
def list_achievements(db: Session = Depends(get_db)) -> list[Achievement]:
    return db.query(Achievement).all()


@app.get("/api/achievements/me", response_model=list[AchievementOut])
def my_achievements(
    user: User = Depends(current_user), db: Session = Depends(get_db)
) -> list[Achievement]:
    return (
        db.query(Achievement)
        .join(PlayerAchievement, PlayerAchievement.achievement_id == Achievement.id)
        .filter(PlayerAchievement.user_id == user.id)
        .all()
    )


@app.get("/api/challenges", response_model=list[ChallengeOut])
def list_challenges(db: Session = Depends(get_db)) -> list[Challenge]:
    return db.query(Challenge).all()


@app.post("/api/challenges/{challenge_id}/attempt", response_model=AttemptOut)
def attempt_challenge(
    challenge_id: str,
    payload: AttemptIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> AttemptOut:
    challenge = db.get(Challenge, challenge_id)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Unknown challenge")

    correct = payload.answer.strip().lower() == challenge.answer.strip().lower()
    already_solved = (
        db.query(ChallengeAttempt)
        .filter(
            ChallengeAttempt.user_id == user.id,
            ChallengeAttempt.challenge_id == challenge_id,
            ChallengeAttempt.correct.is_(True),
        )
        .first()
        is not None
    )
    db.add(
        ChallengeAttempt(
            user_id=user.id,
            challenge_id=challenge_id,
            submitted_answer=payload.answer[:200],
            correct=correct,
        )
    )
    profile = profile_for(db, user)
    awarded = 0
    if correct and not already_solved:
        awarded = challenge.xp_reward
        profile.xp += awarded
        if challenge_id not in profile.solved_puzzles:
            profile.solved_puzzles = [*profile.solved_puzzles, challenge_id]
    db.commit()

    return AttemptOut(
        correct=correct,
        xp_awarded=awarded,
        explanation=challenge.explanation if correct else "Incorrect. Review the method and try again.",
        total_xp=profile.xp,
    )


@app.get("/api/networks", response_model=list[NetworkOut])
def list_networks(db: Session = Depends(get_db)) -> list[SimulatedNetwork]:
    return db.query(SimulatedNetwork).all()


@app.post("/api/reports", response_model=ReportOut, status_code=201)
def create_report(
    payload: ReportIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> SavedReport:
    if payload.mission_id and db.get(Mission, payload.mission_id) is None:
        raise HTTPException(status_code=404, detail="Unknown mission")
    report = SavedReport(
        user_id=user.id,
        mission_id=payload.mission_id,
        title=payload.title,
        body=payload.body,
        findings=payload.findings,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@app.get("/api/reports", response_model=list[ReportOut])
def list_reports(
    user: User = Depends(current_user), db: Session = Depends(get_db)
) -> list[SavedReport]:
    return (
        db.query(SavedReport)
        .filter(SavedReport.user_id == user.id)
        .order_by(SavedReport.created_at.desc())
        .all()
    )


@app.get("/api/leaderboard", response_model=list[LeaderboardRow])
def leaderboard(db: Session = Depends(get_db)) -> list[LeaderboardRow]:
    rows = (
        db.query(User.handle, PlayerProfile.xp)
        .join(PlayerProfile, PlayerProfile.user_id == User.id)
        .order_by(PlayerProfile.xp.desc())
        .limit(20)
        .all()
    )
    return [LeaderboardRow(handle=handle, xp=xp) for handle, xp in rows]


@app.get("/api/stats", response_model=dict)
def stats(db: Session = Depends(get_db)) -> dict:
    return {
        "operators": db.query(func.count(User.id)).scalar() or 0,
        "missions": db.query(func.count(Mission.id)).scalar() or 0,
        "achievements": db.query(func.count(Achievement.id)).scalar() or 0,
        "simulation": True,
    }
