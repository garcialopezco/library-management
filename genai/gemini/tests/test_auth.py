from app.core.security import get_password_hash
from app.models.models import User


def test_login_success(client, session):
    # Seed a user
    user = User(
        email="test@example.com",
        name="Test User",
        password_hash=get_password_hash("testpassword"),
    )
    session.add(user)
    session.commit()

    response = client.post(
        "/sessions", json={"email": "test@example.com", "password": "testpassword"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_invalid_credentials(client, session):
    response = client.post(
        "/sessions", json={"email": "wrong@example.com", "password": "wrongpassword"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"
