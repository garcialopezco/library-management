# API Guidelines

Operational reference for adding or modifying endpoints under `/api/v1`. Read this before writing a new endpoint. The **why** lives in the ADRs; this document is the **what** and the **how**.

## Scope

Covers:
- Request, response, and error shapes.
- Pagination and filtering conventions.
- OpenAPI documentation completeness.
- Testing discipline (rswag contracts plus plain RSpec behavior specs).
- Authorization, soft delete, serialization.
- Naming and commit conventions.

Does not cover:
- Functional requirements (see `docs/FUNCTIONAL_REQUIREMENTS.md`).
- Architectural rationale (see `docs/adr/`).

## 1. Request conventions

- JSON over HTTPS, UTF-8.
- Bodies are flat. The JSON object is the resource representation; no wrapping under the resource name.
- Strong params are flat. Use `params.permit(:field1, :field2, ...)`. Do not use `params.require(:<resource>).permit(...)`. Do not add, modify, or rely on `wrap_parameters` configuration. Canonical example: `api/app/controllers/api/v1/users_controller.rb#user_params`.
- Strong params permit **only fields the client is allowed to set**. Server-derived fields (`available_copies`, `role` on signup, timestamps) are never mass-assigned, even if the client sends them.
- Required headers:
  - `Content-Type: application/json` on any request with a body.
  - `Authorization: Bearer <token>` on authenticated endpoints.
- Filters and pagination travel as query-string parameters, not headers.

See ADR-011 for the rationale.

## 2. Response conventions

Three shapes, chosen by what is being returned.

### Individual resource

Flat. The serialized resource at the root.

```json
{ "id": 42, "title": "...", "author": "..." }
```

Examples: `POST /users` (returns the created user), `GET /books/:id`, `POST /books`, `PATCH /books/:id`.

### Collection

`{ data, meta }` envelope when the response carries metadata (pagination counters, filter echoes, totals).

```json
{
  "data": [ { "id": 1 }, { "id": 2 } ],
  "meta": { "page": 1, "per_page": 20, "total": 37 }
}
```

Bare array is acceptable only when the collection will never carry metadata. **Default to envelope when in doubt.**

### Dashboard or aggregated view

Custom envelope shaped to the view. Not a REST resource; do not pretend it is.

```json
{
  "totals":          { "books": 120, "borrowings_active": 18, "members_overdue": 3 },
  "due_today":       [ { "id": 1 } ],
  "overdue_members": [ { "id": 2 } ]
}
```

Each dashboard endpoint declares its own schema in `components/schemas`.

### Errors

Always `{ errors: [ "message", ... ] }` with the appropriate HTTP status.

```json
{ "errors": [ "Name can't be blank" ] }
```

Never return a raw string, a singular `error` key, or nested error structures.

## 3. Pagination

Query parameters:

- `page` (integer, default `1`).
- `per_page` (integer, default `20`, max `100`). Values above the cap are clamped silently.

Meta fields (for collection responses):

- `page` (integer): current page.
- `per_page` (integer): items per page returned.
- `total` (integer): total item count across all pages **for the applied filters**.

Implementation: `pagy` gem, configured in `api/config/initializers/pagy.rb`.

Filters compose on top of pagination: `meta.total` reflects the filtered total, not the unfiltered one.

## 4. OpenAPI documentation

Every endpoint has a `schema` block in its rswag `response`. Prose-only descriptions are not acceptable for request or response bodies.

**Component schemas** live in `api/spec/swagger_helper.rb` under `components.schemas`. The following schemas are the target set once contract hardening is complete (slices 3 and 4); new resources add their own following the same naming convention: `<Resource>`, `<Resource>List`, plus any dashboard-specific envelope.

| Schema | Shape |
|---|---|
| `User` | `id, email_address, role, name, created_at` |
| `AuthSuccess` | `{ token, user: User }` |
| `ErrorEnvelope` | `{ errors: string[] }` |
| `Book` | `id, title, author, genre, isbn, total_copies, available_copies, created_at, updated_at` |
| `PaginationMeta` | `{ page, per_page, total }` |
| `BookList` | `{ data: Book[], meta: PaginationMeta }` |

Reference schemas in rswag with `schema '$ref' => '#/components/schemas/Book'` (or the equivalent symbol-style hash).

Error responses explicitly reference `ErrorEnvelope`. 2xx responses reference the resource schema or its list envelope. 204 responses carry no schema.

Regenerate after every spec change:

```bash
bundle exec rake rswag:specs:swaggerize
```

The generated `api/swagger/v1/swagger.yaml` is committed. Running the command again with no changes yields an empty diff (idempotent).

## 5. Testing discipline

- **rswag specs** document the contract: shape, status code, presence of headers and fields. These become the OpenAPI YAML.
- **Plain `describe` specs** cover behavior the contract cannot express. Examples: "after DELETE, the book is hidden from index and show", "token revocation chain", "mass assignment ignores `available_copies`". They live in the same file as the rswag blocks.
- **Shared examples** cover cross-cutting concerns (for example, `requires_authentication`). See `api/spec/support/`.
- TDD per cycle (Red, Green, Refactor). One commit per full cycle.
- Run rubocop and rspec after every change, not just at the end of the slice. Lefthook enforces this on commit.

## 6. Authorization

See ADR-004.

- `ApplicationController` includes `Pundit::Authorization`.
- `pundit_user` returns `Current.user` (overridden in `ApplicationController`).
- Every action in an authenticated controller calls either `authorize <record>` or `policy_scope(<Class>)`. No action leaks all records.
- Policies live in `app/policies/<resource>_policy.rb` and extend `ApplicationPolicy`.
- `Pundit::NotAuthorizedError` is caught in `ApplicationController` and rendered as `{ errors: ["Not authorized"] }` with status `403`.

## 7. Soft delete

See ADR-010.

- `SoftDeletable` concern provides `kept` and `discarded` scopes plus a `discard!` method.
- Soft-deletable resources `include SoftDeletable` and gain a `discarded_at:datetime` column.
- Controllers fetch records through `policy_scope(<Class>)`, whose default `resolve` returns `scope.kept`. Discarded records return `404` from `show`, `update`, `destroy`.
- `destroy` calls `record.discard!` and returns `204 No Content`.

## 8. Serialization

See ADR-008.

- Serializers are POROs under `api/app/serializers/<resource>_serializer.rb`.
- `initialize(record)` stores the record; `as_json` returns a hash of the exposed fields only.
- No implicit association inclusion. If the client needs nested data, list it explicitly.
- Fields that expose internal state (`discarded_at`, `password_digest`) are never serialized.

## 9. Naming

- Routes live under `/api/v1/<resource>`.
- Controllers namespaced `Api::V1::<Resource>Controller`, one per resource, thin.
- Request specs at `api/spec/requests/api/v1/<resource>_spec.rb`.
- Model specs at `api/spec/models/<resource>_spec.rb`.
- Policy specs at `api/spec/policies/<resource>_policy_spec.rb`.

## 10. Commit conventions

- Conventional Commits: `type(scope): subject`.
- Scope is the project area (`api` or `web`), not the feature.
- Subject is lowercase, imperative (`add`, `fix`, `regenerate`), no trailing period.
- Common types in this project: `feat`, `fix`, `test`, `refactor`, `chore`, `docs`.

## 11. Time

- Application timezone is set in `api/config/application.rb` via `config.time_zone`. All date and time logic (overdue checks, "due today", timestamps rendered to clients) resolves in that zone.
- `Time.current` and `Date.current` are the canonical entry points. Avoid `Time.now` and `Date.today`, which ignore the configured zone.

## 12. Documentation hygiene

- `FUNCTIONAL_REQUIREMENTS.md` is updated whenever an endpoint's observable behavior changes.
- New architectural decisions get their own ADR; amendments are appended to the ADR they amend under a dated heading.

## References

- `docs/adr/0003-authentication-rails-8-bearer-tokens.md`
- `docs/adr/0004-authorization-with-pundit.md`
- `docs/adr/0008-serializers-as-poros.md`
- `docs/adr/0009-api-docs-with-rswag.md`
- `docs/adr/0010-soft-delete-strategy.md`
- `docs/adr/0011-api-request-and-response-shape.md`
- `api/CLAUDE.md`
- `docs/FUNCTIONAL_REQUIREMENTS.md`
