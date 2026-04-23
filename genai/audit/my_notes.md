## Deliberate omissions

### ORM
Not specified; agent picks.

- SQLModel: minimal, FastAPI-marketed. Couples persistence to API contract. Less mature.
- SQLAlchemy 2.x sync + Pydantic: mature, clear SoC. More boilerplate.
- SQLAlchemy 2.x async + Pydantic: non-blocking, but wasted on SQLite.
- stdlib sqlite3: zero deps. Manual everything.

Likely default: SQLModel. If justified only with "because FastAPI" -> push back on SoC.

### Task field shapes
Types, constraints, required/optional mostly unstated. Status transitions, past due_date, pagination deliberately unstated.

- id: int autoinc PK. UUID ok but unusual on SQLite.
- title: str, required. Max 200-255 reasonable.
- description: str/text, optional.
- due_date: date, optional. Past dates allowed.
- user_id: FK int, from token. Never from body.
- created_at, updated_at: datetime, system-managed. Not in PDF; adding them = maturity.

Signals:

- Timestamps unprompted: maturity.
- Forward-only due_date / strict status transitions: over-engineering, correct.
- user_id in body: critical security failure.

### REST semantics and error handling
"Strictly RESTful" stated; codes per action and error shape not.

Codes:

- GET /tasks -> 200. POST /tasks -> 201. GET /tasks/{id} -> 200. PATCH -> 200. DELETE -> 204 (or 200+body).
- POST /sessions -> 200 (or 201).
- No token -> 401. Body validation -> 422. Unknown id -> 404.

Error body: FastAPI default `{"detail": ...}` ok. Custom or RFC 7807 ok if consistent. Mixed shapes -> failure.

Signals:

- 404 for validation errors: wrong, correct to 422.
- Missing 401 on protected: critical.
- Mixed error shapes: correct.

### External endpoint exercises
Tool not picked.

curl ok, httpie ok if installed, Postman/Insomnia ok if committed, shell runner = maturity.

Missing auth flow or hardcoded token literals -> correct.

### Database schema management
Not specified.

create_all() on startup ok. Alembic invisible ok if acceptance holds. Alembic with separate command -> failure. No schema creation -> critical.

### Email validation
Plain str weak, regex in app code non-idiomatic, Pydantic EmailStr better.

## Common LLM pitfalls

### JWT algorithm validation
`jwt.decode(..., algorithms=["HS256"])` must be explicit. Missing arg -> `alg: none` bypass.

### SQLite foreign keys
Off by default. `PRAGMA foreign_keys = ON` per connection (SQLAlchemy event hook). Without it, FKs in schema are decorative.

### PATCH semantics
Partial update requires `model_dump(exclude_unset=True)`. Otherwise unset fields get nulled out.

### response_model declaration
`@app.post(..., response_model=TaskOut)` for OpenAPI completeness. Missing -> anemic Swagger.

### Test isolation
Fresh DB per test (in-memory fixture). Shared state -> order-dependent failures.

### CORS
Off by default in FastAPI. Add middleware if browser is a consumer. Avoid `allow_origins=["*"]` with `allow_credentials=True`.
