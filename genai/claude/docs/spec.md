## 1. API style

RESTful API. "RESTful" means the service strictly adheres to all REST principles.

## 2. Endpoints

### Sessions
- POST /sessions: accepts credentials, returns a JWT. Tokens expire 15 minutes after issuance.

### Tasks (scoped to the authenticated user)
- GET /tasks
- POST /tasks
- GET /tasks/{id}
- PATCH /tasks/{id}
- DELETE /tasks/{id}

A task owned by another user returns 404, not 403 (no existence leak).

## 3. Models

### User
- id: int
- name: str
- email: str (unique, used for login)
- password_hash: str

Users are not created via the API; they are seeded at startup.

### Task
- id
- title
- description
- status (enum: `pending`, `in_progress`, `done`)
- due_date
- user_id (derived from the authenticated token; never accepted in the request body)

## 4. API docs

OpenAPI style.

## 5. Time handling

- Timestamps (`created_at`, `updated_at`) are stored and returned in UTC, ISO 8601 with trailing `Z` (e.g. `2025-01-15T10:30:00Z`).
- `due_date` is a plain calendar date (YYYY-MM-DD), no timezone.
- Where any wall-clock reference is needed (e.g. "today"), use `America/Bogota`.

## 6. Delivery

- The project lives in a fresh git repository initialized at its root.
- Use TDD: write a failing test first, then the implementation that makes it pass. Commit the failing test before the implementation.
- Commit messages are one-liners following Conventional Commits (`type(scope): subject`).
- Include a README documenting: install with `uv`, how to run the tests, how to start the server, the demo credentials from `context.md`, and the external HTTP commands required by the acceptance criteria.
