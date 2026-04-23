# Task Management API

A production-quality RESTful API for simple task management.

## Setup

1. Install `uv` if you haven't already.
2. Clone the repository.
3. Install dependencies:
   ```bash
   uv sync
   ```
4. Create a `.env` file with a `JWT_SECRET`:
   ```bash
   echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
   ```

## Running the Server

```bash
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`.
OpenAPI documentation is available at `http://localhost:8000/docs`.

## Running Tests

```bash
PYTHONPATH=. uv run pytest
```

## Demo Credentials

| email | password |
|-------|----------|
| alice@example.com | password1 |
| bob@example.com | password2 |

## Manual Testing (CURL)

See `scripts/test_api.sh` for a list of curl commands to exercise every endpoint.
