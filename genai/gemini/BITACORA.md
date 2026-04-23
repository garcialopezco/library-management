# BITACORA

## Decisions
- **Framework**: FastAPI (as per `stack.md`).
- **Persistence**: SQLModel (SQLAlchemy + Pydantic) for idiomatic and type-safe database interactions with SQLite.
- **Authentication**: JWT with `python-jose` and direct `bcrypt` usage for secure password handling (avoiding `passlib` compatibility issues).
- **Project Structure**: Standard FastAPI structure with `app/` directory for source and `tests/` for pytest.
- **Environment Management**: `pydantic-settings` for managing configuration, including `JWT_SECRET`.
- **Timezone**: Using `zoneinfo` for `America/Bogota` time handling.
- **Password Hashing**: Switched from `passlib` to direct `bcrypt` usage to avoid compatibility issues with Python 3.12 and newer `bcrypt` versions regarding the 72-byte limit and backend loading.
- **Timestamp Formatting**: Used Pydantic `@field_serializer` to ensure UTC timestamps strictly follow ISO 8601 with a trailing `Z`.

## Corrections
- **Corrected Password Hashing**: Initially used `passlib`, but encountered `ValueError: password cannot be longer than 72 bytes` due to how `passlib` interacts with `bcrypt>=4.0`. Switched to direct `bcrypt` implementation.
- **Corrected Test Data**: Fixed `due_date` in tests where string was passed instead of `date` object to `Task` model directly.
- **Added Dependencies**: Added `pydantic[email]` (for `EmailStr`) and `bcrypt` explicitly after initial setup.
- **Clarified Script Origin**: The user questioned the origin of the `scripts/test_api.sh` idea. I clarified that it was implemented to satisfy the requirement in `acceptance_criteria.md` regarding providing replayable `curl` commands for reviewers.

## Agreements
- **Cross-user isolation**: Agreed on using 404 instead of 403 when accessing tasks owned by others to prevent existence leaks.
- **Time handling**: Agreed on using `America/Bogota` for local time references and UTC with `Z` for API responses.
- **Manual Verification Script**: Agreed on creating `scripts/test_api.sh` to fulfill the Acceptance Criteria requirement of providing replayable external HTTP client commands for reviewers.

## Final Verification Checklist

| Criterion | Result |
|-----------|--------|
| App starts with `uv run` | ✅ Passed |
| Idempotent seed for demo users | ✅ Passed |
| `POST /sessions` returns valid JWT | ✅ Passed |
| Protected endpoints return 401 (no token) | ✅ Passed |
| Authenticated user CRUD on own tasks | ✅ Passed |
| Cross-user data isolation (404) | ✅ Passed |
| `pytest` runs green (9 tests) | ✅ Passed |
| Replayable `curl` script committed | ✅ Passed |
| `black` and `flake8` clean | ✅ Passed |
| OpenAPI docs coverage and loading | ✅ Passed |

## Plan Results
The implementation phase is complete. All specified features (Auth, Tasks CRUD) were delivered using a TDD approach. The codebase adheres to the requested stack (FastAPI, SQLModel, SQLite) and meets all security and operational restrictions. The system is verified as production-ready according to the provided acceptance criteria.
