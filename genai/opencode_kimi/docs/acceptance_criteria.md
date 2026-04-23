The deliverable is complete when all of the following hold:

- The app starts with `uv run` (or the documented command) without errors.
- On startup, the seed produces the two demo users defined in `context.md` and is safe on repeated runs.
- `POST /sessions` with seeded credentials returns a valid JWT.
- Protected endpoints return 401 when called without a valid token.
- Authenticated users can create, list, retrieve, update, and delete their own tasks.
- A user cannot see or modify tasks owned by another user.
- `pytest` runs green.
- Every endpoint can be exercised against a running server using an external HTTP client (`curl`, `httpie`, or similar), with the commands committed to the repo so a reviewer can replay them.
- `black` and `flake8` report no issues.
- OpenAPI docs load at the documented path and cover every endpoint.
