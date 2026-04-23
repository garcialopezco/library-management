from datetime import date
import pytest
from sqlmodel import select
from app.core.security import get_password_hash, create_access_token
from app.models.models import User, Task


@pytest.fixture(name="token")
def token_fixture(session):
    user = User(
        email="alice@example.com",
        name="Alice",
        password_hash=get_password_hash("password1"),
    )
    session.add(user)
    session.commit()
    return create_access_token(subject=user.email)


@pytest.fixture(name="auth_header")
def auth_header_fixture(token):
    return {"Authorization": f"Bearer {token}"}


def test_create_task(client, auth_header):
    response = client.post(
        "/tasks",
        headers=auth_header,
        json={
            "title": "Test Task",
            "description": "Test Description",
            "due_date": "2026-04-25",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Test Task"
    assert data["status"] == "pending"
    assert "id" in data


def test_get_tasks(client, session, auth_header):
    # Get user
    statement = select(User).where(User.email == "alice@example.com")
    user = session.exec(statement).first()
    task = Task(title="Existing Task", due_date=date(2026, 4, 25), user_id=user.id)
    session.add(task)
    session.commit()

    response = client.get("/tasks", headers=auth_header)
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert any(t["title"] == "Existing Task" for t in data)


def test_get_task_by_id(client, session, auth_header):
    statement = select(User).where(User.email == "alice@example.com")
    user = session.exec(statement).first()
    task = Task(title="Specific Task", due_date=date(2026, 4, 25), user_id=user.id)
    session.add(task)
    session.commit()

    response = client.get(f"/tasks/{task.id}", headers=auth_header)
    assert response.status_code == 200
    assert response.json()["title"] == "Specific Task"


def test_get_task_not_found_or_not_owned(client, session, auth_header):
    # Create another user and their task
    other_user = User(
        email="bob@example.com",
        name="Bob",
        password_hash=get_password_hash("password2"),
    )
    session.add(other_user)
    session.commit()

    other_task = Task(
        title="Bob's Task", due_date=date(2026, 4, 25), user_id=other_user.id
    )
    session.add(other_task)
    session.commit()

    # Alice tries to get Bob's task
    response = client.get(f"/tasks/{other_task.id}", headers=auth_header)
    assert response.status_code == 404


def test_update_task(client, session, auth_header):
    statement = select(User).where(User.email == "alice@example.com")
    user = session.exec(statement).first()
    task = Task(title="To Update", due_date=date(2026, 4, 25), user_id=user.id)
    session.add(task)
    session.commit()

    response = client.patch(
        f"/tasks/{task.id}",
        headers=auth_header,
        json={"title": "Updated Title", "status": "done"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Title"
    assert data["status"] == "done"


def test_delete_task(client, session, auth_header):
    statement = select(User).where(User.email == "alice@example.com")
    user = session.exec(statement).first()
    task = Task(title="To Delete", due_date=date(2026, 4, 25), user_id=user.id)
    session.add(task)
    session.commit()

    response = client.delete(f"/tasks/{task.id}", headers=auth_header)
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

    # Verify deleted
    response = client.get(f"/tasks/{task.id}", headers=auth_header)
    assert response.status_code == 404

def test_unauthorized_access(client):
    response = client.get("/tasks")
    assert response.status_code == 401
