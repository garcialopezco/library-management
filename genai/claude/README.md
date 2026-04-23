# Task Management API

A RESTful task management API built with FastAPI, SQLAlchemy 2.x, and SQLite.

## Requirements

- Python 3.12+
- [uv](https://docs.astral.sh/uv/) package manager
- `jq` (for the HTTP replay script — `brew install jq`)

## Install

```bash
uv sync --extra dev
```

## Configure

Copy `.env.example` to `.env` and set a strong secret:

```bash
cp .env.example .env
# Edit .env and set JWT_SECRET to at least 32 random characters
```

The app will refuse to start if `JWT_SECRET` is not set.

## Run the server

```bash
uv run uvicorn app.main:app --reload
```

The server starts at `http://localhost:8000`. On first start it creates `app.db` and seeds the two demo users.

## Run the tests

```bash
uv run pytest -v
```

No manual migration or setup step is needed — tests use an in-memory SQLite database.

## Code quality

```bash
uv run black --check app/ tests/
uv run flake8 app/ tests/
```

## API docs

OpenAPI docs are available at `http://localhost:8000/docs` once the server is running.

## Demo credentials

| Email | Password |
|-------|----------|
| alice@example.com | password1 |
| bob@example.com | password2 |

Users are seeded automatically and cannot be created via the API.

## Replay all endpoints

With the server running:

```bash
bash http/requests.sh
```

The script logs into both accounts, creates a task as Alice, demonstrates cross-user isolation (Bob cannot see Alice's task), and cleans up.

## Manual curl examples

### Login

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/sessions \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password1"}' \
  | jq -r '.token')
```

### Create a task

```bash
curl -s -X POST http://localhost:8000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Buy groceries","status":"pending","due_date":"2026-06-01"}' | jq .
```

### List tasks

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/tasks | jq .
```

### Update a task (partial)

```bash
curl -s -X PATCH http://localhost:8000/tasks/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"status":"done"}' | jq .
```

### Delete a task

```bash
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:8000/tasks/1
```

### 401 without token

```bash
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:8000/tasks
```
