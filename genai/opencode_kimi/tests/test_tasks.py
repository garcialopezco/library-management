class TestTaskCRUD:
    def test_create_task(self, client, alice_headers):
        response = client.post(
            "/tasks",
            json={
                "title": "Buy groceries",
                "description": "Milk, eggs, bread",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "Buy groceries"
        assert data["description"] == "Milk, eggs, bread"
        assert data["status"] == "pending"
        assert data["due_date"] == "2025-01-15"
        assert data["user_id"] == 1
        assert "id" in data
        assert "created_at" in data
        assert "updated_at" in data
        assert data["created_at"].endswith("Z")
        assert data["updated_at"].endswith("Z")

    def test_list_tasks(self, client, alice_headers):
        client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        client.post(
            "/tasks",
            json={
                "title": "Task 2",
                "description": "Desc 2",
                "status": "in_progress",
                "due_date": "2025-01-16",
            },
            headers=alice_headers,
        )
        response = client.get("/tasks", headers=alice_headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 2

    def test_list_tasks_filter_by_status(self, client, alice_headers):
        client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        client.post(
            "/tasks",
            json={
                "title": "Task 2",
                "description": "Desc 2",
                "status": "done",
                "due_date": "2025-01-16",
            },
            headers=alice_headers,
        )
        response = client.get("/tasks?status=pending", headers=alice_headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["status"] == "pending"

    def test_list_tasks_filter_by_due_date(self, client, alice_headers):
        client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        client.post(
            "/tasks",
            json={
                "title": "Task 2",
                "description": "Desc 2",
                "status": "pending",
                "due_date": "2025-01-16",
            },
            headers=alice_headers,
        )
        response = client.get("/tasks?due_date=2025-01-15", headers=alice_headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["due_date"] == "2025-01-15"

    def test_retrieve_task(self, client, alice_headers):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.get(f"/tasks/{task_id}", headers=alice_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == task_id
        assert data["title"] == "Task 1"

    def test_retrieve_nonexistent_task_returns_404(self, client, alice_headers):
        response = client.get("/tasks/9999", headers=alice_headers)
        assert response.status_code == 404

    def test_update_task(self, client, alice_headers):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.patch(
            f"/tasks/{task_id}",
            json={"title": "Updated Task", "status": "in_progress"},
            headers=alice_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Task"
        assert data["status"] == "in_progress"
        assert data["description"] == "Desc 1"

    def test_update_nonexistent_task_returns_404(self, client, alice_headers):
        response = client.patch(
            "/tasks/9999",
            json={"title": "Updated Task"},
            headers=alice_headers,
        )
        assert response.status_code == 404

    def test_delete_task(self, client, alice_headers):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Task 1",
                "description": "Desc 1",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.delete(f"/tasks/{task_id}", headers=alice_headers)
        assert response.status_code == 204
        get_resp = client.get(f"/tasks/{task_id}", headers=alice_headers)
        assert get_resp.status_code == 404

    def test_delete_nonexistent_task_returns_404(self, client, alice_headers):
        response = client.delete("/tasks/9999", headers=alice_headers)
        assert response.status_code == 404


class TestCrossUserAccess:
    def test_user_cannot_see_other_users_task(self, client, alice_headers, bob_headers):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Alice Task",
                "description": "Secret",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.get(f"/tasks/{task_id}", headers=bob_headers)
        assert response.status_code == 404

    def test_user_cannot_update_other_users_task(
        self, client, alice_headers, bob_headers
    ):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Alice Task",
                "description": "Secret",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.patch(
            f"/tasks/{task_id}",
            json={"title": "Hacked"},
            headers=bob_headers,
        )
        assert response.status_code == 404

    def test_user_cannot_delete_other_users_task(
        self, client, alice_headers, bob_headers
    ):
        create_resp = client.post(
            "/tasks",
            json={
                "title": "Alice Task",
                "description": "Secret",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        task_id = create_resp.json()["id"]
        response = client.delete(f"/tasks/{task_id}", headers=bob_headers)
        assert response.status_code == 404

    def test_user_cannot_list_other_users_tasks(
        self, client, alice_headers, bob_headers
    ):
        client.post(
            "/tasks",
            json={
                "title": "Alice Task",
                "description": "Secret",
                "status": "pending",
                "due_date": "2025-01-15",
            },
            headers=alice_headers,
        )
        response = client.get("/tasks", headers=bob_headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 0
