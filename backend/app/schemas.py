from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterIn(BaseModel):
    handle: str = Field(min_length=3, max_length=40, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: EmailStr
    password: str = Field(min_length=10, max_length=200)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    handle: str
    email: str
    created_at: datetime


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    xp: int
    facts: list
    solved_puzzles: list
    missions: dict
    settings: dict


class MeOut(BaseModel):
    user: UserOut
    profile: ProfileOut
    achievements: list[str]


class ProgressIn(BaseModel):
    xp: int = Field(ge=0, le=1_000_000)
    facts: list[str] = Field(default_factory=list, max_length=500)
    solved_puzzles: list[str] = Field(default_factory=list, max_length=500)
    missions: dict = Field(default_factory=dict)
    settings: dict = Field(default_factory=dict)
    achievements: list[str] = Field(default_factory=list, max_length=100)


class MissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_index: int
    title: str
    codename: str
    difficulty: str
    brief: str
    xp_reward: int
    objectives: list


class MissionProgressIn(BaseModel):
    status: str = Field(pattern=r"^(locked|active|complete)$")
    objectives_completed: list[str] = Field(default_factory=list)
    completed: bool = False


class MissionProgressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    mission_id: str
    status: str
    objectives_completed: list
    completed_at: datetime | None


class TerminalSessionIn(BaseModel):
    name: str = Field(default="session", max_length=80)


class TerminalSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    created_at: datetime
    last_active_at: datetime


class HistoryIn(BaseModel):
    command: str = Field(min_length=1, max_length=300)
    output: str = Field(default="", max_length=20_000)


class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    command: str
    output: str
    created_at: datetime


class AchievementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    xp_reward: int
    secret: bool


class ChallengeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    kind: str
    difficulty: str
    prompt: str
    payload: str
    xp_reward: int


class AttemptIn(BaseModel):
    answer: str = Field(min_length=1, max_length=200)


class AttemptOut(BaseModel):
    correct: bool
    xp_awarded: int
    explanation: str
    total_xp: int


class ReportIn(BaseModel):
    mission_id: str | None = None
    title: str = Field(min_length=1, max_length=160)
    body: str = Field(min_length=1, max_length=20_000)
    findings: dict = Field(default_factory=dict)


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    mission_id: str | None
    title: str
    body: str
    findings: dict
    created_at: datetime


class NetworkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    cidr: str
    description: str
    topology: dict


class LeaderboardRow(BaseModel):
    handle: str
    xp: int


class HealthOut(BaseModel):
    status: str
    environment: str
    simulation: bool = True
