"""API tests use an isolated in-memory SQLite database and never touch production data."""

import os
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from backend.app.database import Base, get_db  # noqa: E402
from backend.app.main import app  # noqa: E402
from backend.app.seed import seed_database  # noqa: E402

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture(autouse=True)
def database():
    Base.metadata.create_all(bind=engine)
    with TestingSession() as db:
        seed_database(db)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    # No context manager: requests run without invoking the production lifespan.
    yield TestClient(app)
    app.dependency_overrides.clear()


def register(client, handle="ghost", email="ghost@example.com", password="correct-horse-battery"):
    response = client.post(
        "/api/auth/register",
        json={"handle": handle, "email": email, "password": password},
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["simulation"] is True


def test_register_login_and_me(client):
    headers = register(client)
    me = client.get("/api/me", headers=headers)
    assert me.status_code == 200
    body = me.json()
    assert body["user"]["handle"] == "ghost"
    assert body["profile"]["xp"] == 0

    login = client.post(
        "/api/auth/login",
        json={"email": "ghost@example.com", "password": "correct-horse-battery"},
    )
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"


def test_rejects_bad_credentials_and_duplicates(client):
    register(client)
    bad = client.post(
        "/api/auth/login",
        json={"email": "ghost@example.com", "password": "wrong-password-123"},
    )
    assert bad.status_code == 401

    duplicate = client.post(
        "/api/auth/register",
        json={"handle": "ghost", "email": "other@example.com", "password": "another-strong-pass"},
    )
    assert duplicate.status_code == 409


def test_protected_routes_require_token(client):
    assert client.get("/api/me").status_code == 401
    assert client.put("/api/progress", json={"xp": 10}).status_code == 401
    assert client.get("/api/terminal/sessions").status_code == 401


def test_progress_is_scoped_per_user(client):
    first = register(client, "alpha", "alpha@example.com")
    second = register(client, "beta", "beta@example.com")

    payload = {
        "xp": 500,
        "facts": ["scan:10.0.4.0/24", "inspect:db-01"],
        "solved_puzzles": ["m1-password"],
        "missions": {"m1": {"completed": True}},
        "settings": {"theme": "green"},
        "achievements": ["first-contact", "cartographer", "does-not-exist"],
    }
    saved = client.put("/api/progress", json=payload, headers=first)
    assert saved.status_code == 200, saved.text
    assert saved.json()["profile"]["xp"] == 500
    assert set(saved.json()["achievements"]) == {"first-contact", "cartographer"}

    other = client.get("/api/me", headers=second).json()
    assert other["profile"]["xp"] == 0
    assert other["achievements"] == []


def test_missions_and_progress(client):
    headers = register(client)
    missions = client.get("/api/missions")
    assert missions.status_code == 200
    assert len(missions.json()) == 5
    assert missions.json()[0]["id"] == "m1"

    updated = client.put(
        "/api/missions/m1/progress",
        json={"status": "complete", "objectives_completed": ["scan"], "completed": True},
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["completed_at"] is not None

    invalid = client.put(
        "/api/missions/unknown/progress",
        json={"status": "active"},
        headers=headers,
    )
    assert invalid.status_code == 404


def test_challenge_attempt_awards_xp_once(client):
    headers = register(client)
    first = client.post("/api/challenges/api-caesar-1/attempt", json={"answer": "firewall"}, headers=headers)
    assert first.status_code == 200
    assert first.json()["correct"] is True
    assert first.json()["xp_awarded"] == 30

    repeat = client.post("/api/challenges/api-caesar-1/attempt", json={"answer": "FIREWALL"}, headers=headers)
    assert repeat.json()["correct"] is True
    assert repeat.json()["xp_awarded"] == 0

    wrong = client.post("/api/challenges/api-caesar-1/attempt", json={"answer": "nope"}, headers=headers)
    assert wrong.json()["correct"] is False


def test_terminal_history_is_private(client):
    owner = register(client, "owner", "owner@example.com")
    intruder = register(client, "intruder", "intruder@example.com")

    created = client.post("/api/terminal/sessions", json={"name": "session 1"}, headers=owner)
    assert created.status_code == 201
    session_id = created.json()["id"]

    logged = client.post(
        f"/api/terminal/sessions/{session_id}/history",
        json={"command": "scan 10.0.4.0/24", "output": "db-01"},
        headers=owner,
    )
    assert logged.status_code == 201

    history = client.get(f"/api/terminal/sessions/{session_id}/history", headers=owner)
    assert len(history.json()) == 1

    forbidden = client.get(f"/api/terminal/sessions/{session_id}/history", headers=intruder)
    assert forbidden.status_code == 404
    blocked = client.post(
        f"/api/terminal/sessions/{session_id}/history",
        json={"command": "ls"},
        headers=intruder,
    )
    assert blocked.status_code == 404


def test_reports_and_leaderboard(client):
    headers = register(client)
    created = client.post(
        "/api/reports",
        json={
            "mission_id": "m1",
            "title": "COLD BOOT report",
            "body": "Found db-01 and recovered the phrase.",
            "findings": {"host": "db-01", "port": 5432},
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["findings"]["host"] == "db-01"

    reports = client.get("/api/reports", headers=headers)
    assert len(reports.json()) == 1

    board = client.get("/api/leaderboard")
    assert board.status_code == 200
    assert board.json()[0]["handle"] == "ghost"


def test_network_seed_is_fictional(client):
    response = client.get("/api/networks")
    assert response.status_code == 200
    networks = response.json()
    assert {network["cidr"] for network in networks} >= {"10.0.4.0/24", "10.0.9.0/24", "10.0.0.0/24"}
