# Task Management API

A RESTful task management API built with FastAPI and SQLite.

## Demo Credentials

| Email | Password |
|-------|----------|
| alice@example.com | password1 |
| bob@example.com | password2 |

## Install

Requires Python >= 3.12 and [uv](https://github.com/astral-sh/uv).

```bash
uv sync
```

## Run Tests

```bash
uv run pytest
```

## Start Server

```bash
export JWT_SECRET="your-secret-key-here"
uv run uvicorn app.main:app --reload
```

Or copy `.env.example` to `.env`, fill in `JWT_SECRET`, and run:

```bash
uv run uvicorn app.main:app --reload
```

## API Documentation

OpenAPI docs are available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## External HTTP Commands

See `scripts/curl_commands.sh` for a complete set of `curl` commands to exercise every endpoint against a running server.

```bash
# Start the server first, then run:
./scripts/curl_commands.sh
```

## Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/sessions` | Authenticate and receive JWT |
| GET | `/tasks` | List own tasks (optional `?status=` and `?due_date=` filters) |
| POST | `/tasks` | Create a new task |
| GET | `/tasks/{id}` | Retrieve a specific task |
| PATCH | `/tasks/{id}` | Update a task |
| DELETE | `/tasks/{id}` | Delete a task |

## Security Notes

- `JWT_SECRET` is required. The application refuses to start without it.
- Passwords are hashed with bcrypt.
- Credentials and JWTs are never logged.
