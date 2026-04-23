class TestSessions:
    def test_login_with_valid_credentials_returns_jwt(self, client):
        response = client.post(
            "/sessions",
            json={"email": "alice@example.com", "password": "password1"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_with_invalid_password_returns_401(self, client):
        response = client.post(
            "/sessions",
            json={"email": "alice@example.com", "password": "wrongpassword"},
        )
        assert response.status_code == 401

    def test_login_with_nonexistent_user_returns_401(self, client):
        response = client.post(
            "/sessions",
            json={"email": "nobody@example.com", "password": "password1"},
        )
        assert response.status_code == 401


class TestProtectedEndpoints:
    def test_get_tasks_without_token_returns_401(self, client):
        response = client.get("/tasks")
        assert response.status_code == 401

    def test_get_tasks_with_invalid_token_returns_401(self, client):
        response = client.get(
            "/tasks", headers={"Authorization": "Bearer invalidtoken"}
        )
        assert response.status_code == 401

    def test_post_tasks_without_token_returns_401(self, client):
        response = client.post(
            "/tasks",
            json={
                "title": "test",
                "description": "test",
                "status": "pending",
                "due_date": "2025-01-15",
            },
        )
        assert response.status_code == 401

    def test_get_task_without_token_returns_401(self, client):
        response = client.get("/tasks/1")
        assert response.status_code == 401

    def test_patch_task_without_token_returns_401(self, client):
        response = client.patch("/tasks/1", json={"title": "updated"})
        assert response.status_code == 401

    def test_delete_task_without_token_returns_401(self, client):
        response = client.delete("/tasks/1")
        assert response.status_code == 401
