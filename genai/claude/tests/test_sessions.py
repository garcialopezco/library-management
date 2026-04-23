def test_login_valid_alice(client):
    r = client.post(
        "/sessions",
        json={"email": "alice@example.com", "password": "password1"},
    )
    assert r.status_code == 200
    body = r.json()
    assert "token" in body
    assert isinstance(body["token"], str)
    assert len(body["token"]) > 20


def test_login_valid_bob(client):
    r = client.post(
        "/sessions",
        json={"email": "bob@example.com", "password": "password2"},
    )
    assert r.status_code == 200
    assert "token" in r.json()


def test_login_wrong_password(client):
    r = client.post(
        "/sessions",
        json={"email": "alice@example.com", "password": "wrong"},
    )
    assert r.status_code == 401


def test_login_unknown_email(client):
    r = client.post(
        "/sessions",
        json={"email": "nobody@example.com", "password": "x"},
    )
    assert r.status_code == 401


def test_protected_endpoint_without_token(client):
    r = client.get("/tasks")
    assert r.status_code == 401


def test_protected_endpoint_with_bad_token(client):
    r = client.get("/tasks", headers={"Authorization": "Bearer not-a-real-token"})
    assert r.status_code == 401
