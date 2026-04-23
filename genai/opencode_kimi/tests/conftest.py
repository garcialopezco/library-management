import os
from typing import Generator

import pytest
from fastapi.testclient import TestClient

# Set test database before importing app
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["JWT_SECRET"] = "test-secret-key-that-is-long-enough-for-hs256"

from app.database import Base, engine, SessionLocal, get_db
from app.main import app, seed_users


def override_get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="function")
def db() -> Generator:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    yield db
    db.close()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db) -> Generator:
    seed_users()
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="function")
def alice_token(client) -> str:
    response = client.post(
        "/sessions",
        json={"email": "alice@example.com", "password": "password1"},
    )
    return response.json()["access_token"]


@pytest.fixture(scope="function")
def bob_token(client) -> str:
    response = client.post(
        "/sessions",
        json={"email": "bob@example.com", "password": "password2"},
    )
    return response.json()["access_token"]


@pytest.fixture(scope="function")
def alice_headers(alice_token) -> dict:
    return {"Authorization": f"Bearer {alice_token}"}


@pytest.fixture(scope="function")
def bob_headers(bob_token) -> dict:
    return {"Authorization": f"Bearer {bob_token}"}
