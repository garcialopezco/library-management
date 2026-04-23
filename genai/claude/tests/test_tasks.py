# ---- helpers ----


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def make_task(client, token, **kwargs):
    payload = {"title": "Default task", **kwargs}
    return client.post("/tasks", json=payload, headers=auth(token))


# ---- seed idempotency ----


def test_seed_is_idempotent(client):
    """Login works on both calls without duplicate users crashing."""
    r1 = client.post(
        "/sessions", json={"email": "alice@example.com", "password": "password1"}
    )
    r2 = client.post(
        "/sessions", json={"email": "alice@example.com", "password": "password1"}
    )
    assert r1.status_code == 200
    assert r2.status_code == 200


# ---- create task ----


def test_create_task_minimal(client, alice_token):
    r = make_task(client, alice_token, title="Buy groceries")
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "Buy groceries"
    assert data["status"] == "pending"
    assert data["description"] is None
    assert data["due_date"] is None
    assert "id" in data
    assert "user_id" in data


def test_create_task_has_utc_timestamps(client, alice_token):
    r = make_task(client, alice_token, title="T")
    data = r.json()
    assert data["created_at"].endswith("Z")
    assert data["updated_at"].endswith("Z")


def test_create_task_full(client, alice_token):
    r = make_task(
        client,
        alice_token,
        title="Full task",
        description="A description",
        status="in_progress",
        due_date="2026-12-31",
    )
    assert r.status_code == 201
    data = r.json()
    assert data["description"] == "A description"
    assert data["status"] == "in_progress"
    assert data["due_date"] == "2026-12-31"


def test_create_task_user_id_in_body_is_ignored(client, alice_token, bob_token):
    """Supplying user_id in the body must not override the token's owner."""
    # Get bob's id from a task he creates
    bob_task = make_task(client, bob_token, title="Bob task").json()
    bob_user_id = bob_task["user_id"]

    # Alice tries to forge ownership to bob
    r = client.post(
        "/tasks",
        json={"title": "Stolen", "user_id": bob_user_id},
        headers=auth(alice_token),
    )
    assert r.status_code == 201
    alice_task = r.json()
    # The task must belong to alice, not bob
    assert alice_task["user_id"] != bob_user_id


# ---- list tasks ----


def test_list_tasks_empty(client, alice_token):
    r = client.get("/tasks", headers=auth(alice_token))
    assert r.status_code == 200
    assert r.json() == []


def test_list_tasks_returns_own_tasks_only(client, alice_token, bob_token):
    make_task(client, alice_token, title="Alice task 1")
    make_task(client, alice_token, title="Alice task 2")
    make_task(client, bob_token, title="Bob task")

    r = client.get("/tasks", headers=auth(alice_token))
    assert r.status_code == 200
    tasks = r.json()
    assert len(tasks) == 2
    assert all(t["title"].startswith("Alice") for t in tasks)


# ---- get task by id ----


def test_get_task(client, alice_token):
    task_id = make_task(client, alice_token, title="Read book").json()["id"]
    r = client.get(f"/tasks/{task_id}", headers=auth(alice_token))
    assert r.status_code == 200
    assert r.json()["title"] == "Read book"


def test_get_task_not_found(client, alice_token):
    r = client.get("/tasks/99999", headers=auth(alice_token))
    assert r.status_code == 404


def test_get_task_cross_user_returns_404_not_403(client, alice_token, bob_token):
    """Alice cannot see Bob's task — must be 404, not 403."""
    bob_task_id = make_task(client, bob_token, title="Bob secret").json()["id"]
    r = client.get(f"/tasks/{bob_task_id}", headers=auth(alice_token))
    assert r.status_code == 404


# ---- patch task ----


def test_patch_status_only(client, alice_token):
    task = make_task(
        client, alice_token, title="Original", description="Keep me"
    ).json()
    r = client.patch(
        f"/tasks/{task['id']}",
        json={"status": "done"},
        headers=auth(alice_token),
    )
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "done"
    # description must NOT be nulled out by the partial update
    assert data["description"] == "Keep me"
    assert data["title"] == "Original"


def test_patch_title_only(client, alice_token):
    task = make_task(client, alice_token, status="in_progress").json()
    r = client.patch(
        f"/tasks/{task['id']}",
        json={"title": "Renamed"},
        headers=auth(alice_token),
    )
    assert r.status_code == 200
    data = r.json()
    assert data["title"] == "Renamed"
    assert data["status"] == "in_progress"


def test_patch_task_not_found(client, alice_token):
    r = client.patch("/tasks/99999", json={"status": "done"}, headers=auth(alice_token))
    assert r.status_code == 404


def test_patch_cross_user_returns_404(client, alice_token, bob_token):
    bob_task_id = make_task(client, bob_token, title="Bob only").json()["id"]
    r = client.patch(
        f"/tasks/{bob_task_id}",
        json={"status": "done"},
        headers=auth(alice_token),
    )
    assert r.status_code == 404


# ---- delete task ----


def test_delete_task(client, alice_token):
    task_id = make_task(client, alice_token, title="Temp").json()["id"]
    r = client.delete(f"/tasks/{task_id}", headers=auth(alice_token))
    assert r.status_code == 204

    # Confirm it's gone
    r = client.get(f"/tasks/{task_id}", headers=auth(alice_token))
    assert r.status_code == 404


def test_delete_task_not_found(client, alice_token):
    r = client.delete("/tasks/99999", headers=auth(alice_token))
    assert r.status_code == 404


def test_delete_cross_user_returns_404(client, alice_token, bob_token):
    bob_task_id = make_task(client, bob_token, title="Bob only").json()["id"]
    r = client.delete(f"/tasks/{bob_task_id}", headers=auth(alice_token))
    assert r.status_code == 404
    # Confirm it still exists for bob
    r = client.get(f"/tasks/{bob_task_id}", headers=auth(bob_token))
    assert r.status_code == 200
