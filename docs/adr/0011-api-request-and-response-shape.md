# ADR-011: API Request and Response Shape Conventions

## Status
Accepted

## Date
2026-04-21

## Amendments

### 2026-04-21 — No migration grace clause

The original text of the "Requests" rule allowed existing controllers to be migrated "when touched for another reason". That escape hatch produced the problem it was meant to prevent: `BooksController` was touched in slice 04 (pagination, collection envelope, typed schemas) but its wrapped create and update payloads were not flattened, leaving `/api/v1/books` inconsistent with `/api/v1/users` after the slice shipped. The ambiguity ("another reason" is judgment-based) allowed the inconsistency to survive a full review cycle. The rule now reads without exception: every `/api/v1` controller, new or existing, accepts flat bodies. Migration debt is paid the moment it is identified, in its own slice if needed. Applied in `docs/plans/slice_07_books_flat_payloads.md`.

## Context

The API had two endpoints live (auth signup and login) when a frontend-developer review surfaced three shape-level problems at once.

First, signup accepted `{ user: { email_address, password } }`. Login accepted the same fields flat, `{ email_address, password }`. Two endpoints, two conventions, zero justification for the asymmetry. This happened because `wrap_parameters` is enabled by default in Rails API mode, and the signup controller used `params.require(:user)` while the sessions controller accessed `params[:email_address]` at the top level. Neither choice was wrong in isolation; the pair was inconsistent because no written rule said "pick one".

Second, every request and response body was documented as prose in the rswag spec (`response "201", "returns the created user"`), not as a `schema` referencing `components/schemas`. The generated `swagger.yaml` carried type-level information only for path parameters and headers; the bodies were English. rswag does not force schema references, and a spec author who does not know the team standard defaults to the loosest form.

Third, `GET /api/v1/books` returns a bare JSON array. The FR-SEARCH-01 endpoint already exists and the catalog will grow pagination on the next iteration. Switching collection shape twice (bare array now, enveloped later) forces the SPA to re-integrate once; deciding the envelope shape now costs the same as deciding it later, minus one round of SPA work.

All three problems share the same root: no written rule for what the wire contract looks like. This ADR writes that rule.

## Decision

All request and response bodies across `/api/v1` follow these rules.

**Requests.** Bodies are flat. The JSON object is the resource representation; no wrapping under the resource name. `params.require(:user)` and its peers are not used in any `/api/v1` controller; the rule applies uniformly to new and existing code. Strong params permit only fields the client is allowed to set; server-derived fields (for example `available_copies`, `role` on signup) are never mass-assigned.

**Responses for a single resource.** Flat. The serialized resource at the root.

```json
{ "id": 42, "title": "...", "author": "..." }
```

**Responses for a collection.** Envelope `{ data: [...], meta: {...} }` when the response carries any metadata (pagination counters, applied-filter echoes, computed totals). Bare array only when the collection has no associated metadata and never will. Default to envelope when in doubt.

```json
{
  "data":  [ { "id": 1 }, { "id": 2 } ],
  "meta":  { "page": 1, "per_page": 20, "total": 37 }
}
```

**Responses for dashboards or aggregated views.** Custom envelope shaped to the view. These are not REST resources; pretending they are produces awkward nested arrays. A dashboard endpoint declares its own schema in `components/schemas` and serializes exactly what the UI needs.

**Errors.** Always `{ "errors": [ "message", ... ] }` with the appropriate HTTP status. Controllers never return plain strings, singular `error`, or nested error structures.

**OpenAPI.** Every endpoint declares its request and response shapes via `schema` blocks in rswag, referencing `components/schemas` with `$ref`. Prose-only response descriptions are no longer acceptable. Shared schemas (`User`, `Book`, `ErrorEnvelope`, `PaginationMeta`, per-resource list envelopes) live in `api/spec/swagger_helper.rb`.

## Consequences

### Positivas
- One rule for every future endpoint; no case-by-case invention.
- The SPA consumes a typed contract; client-code generation from `swagger.yaml` becomes realistic.
- Collection endpoints start with an envelope, so adding pagination or counters later is additive, not a breaking change.
- Dashboard endpoints have a named shape in `components/schemas`, which gives them a first-class place in the generated docs instead of being a special case in prose.
- Error responses are a single shape across the API; the SPA writes one error-handling helper.

### Negativas
- The existing asymmetry (signup's `{user:}` wrapper) has to be broken. The SPA's current signup integration stops working on the day slice 3 ships. There is no intermediate state.
- Slightly more typing per collection response compared to bare arrays.
- Component schemas in `swagger_helper.rb` become a small central file that every new resource has to edit. The alternative (per-spec inline schemas) is worse because it fragments the source of truth.

### Neutrales
- `wrap_parameters` stays enabled at the Rails default. The rule is about what controllers access, not about turning off a framework option that does not bother us when we ignore it.
- The generated `swagger.yaml` grows longer (schemas + refs add lines) but is more useful per line than the previous prose form.

## Scope bounds

This ADR records the decision. Applications land in two subsequent slices:

- `docs/plans/slice_03_auth_typed_docs.md` applies the flat-request rule to signup and adds `User`, `AuthSuccess`, and `ErrorEnvelope` schemas.
- `docs/plans/slice_04_books_envelope_pagination.md` applies the collection-envelope rule to `GET /api/v1/books` and adds `Book`, `BookList`, and `PaginationMeta` schemas.

Future endpoints (borrowings, dashboards) reference this ADR from their own plans.

## Alternatives considered

### Alternativa A: JSON:API
The industry standard-ish answer for rich REST APIs. Ships conventions for includes, sparse fieldsets, relationships, and pagination links. Rejected because the surface does not earn the complexity. Three resources (books, borrowings, users), two roles, three flat filter fields, two dashboards; no polymorphic relationships, no nested includes, no need for sparse fieldsets. The JSON:API envelope (`data`, `meta`, `links`, `jsonapi`, typed resources, relationship objects) would dwarf the payloads it wraps.

### Alternativa B: Keep `wrap_parameters` and standardize on wrapped requests everywhere
A defensible reading: Rails convention says "wrap the root". Rejected for two reasons. First, the SPA has to unwrap every request; the body already describes a resource, wrapping it under its own name is tautological. Second, it makes non-Rails client libraries (where `wrap_parameters` is not a concept) write extra glue for no semantic gain.

### Alternativa C: Decide shape per endpoint, case by case
What we had. Rejected because it produced the asymmetry that triggered this ADR. A written rule is cheaper than a review every time.

### Alternativa D: Bare arrays for all collections; add envelopes only when pagination lands
The lazy-YAGNI read: do not envelope until forced to. Rejected because FR-SEARCH-01 already exists and pagination is next; migrating twice (array, then envelope) costs one extra SPA integration round. Deciding once is cheaper.

## References
- `docs/plans/contract_hardening.md` (the initiative this ADR belongs to).
- `docs/plans/slice_03_auth_typed_docs.md` (first application).
- `docs/plans/slice_04_books_envelope_pagination.md` (second application).
- `docs/API_GUIDELINES.md` (operational reference that cites this ADR).
- ADR-003 (auth): its amendment, landing in slice 3, points to this ADR.
- ADR-008 (serializers as POROs): unrelated to shape; coexists.
- ADR-009 (rswag): the pipeline this ADR constrains.
- `api/spec/swagger_helper.rb` (where `components.schemas` lives).
- `api/CLAUDE.md` (contracts section; strong params, serializers).
