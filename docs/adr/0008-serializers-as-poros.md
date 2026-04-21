# ADR-008: Serializers as Plain Ruby Objects

## Status
Accepted

## Date
2026-04-21

## Context

The API is Rails in `--api` mode (ADR-001), so every response is JSON shaped by code under `app/serializers/` (CLAUDE.md, "Controller layer"). The first slice needs a serializer for the `User` resource: four public fields (`id`, `email_address`, `role`, `created_at`) and one field that must never be exposed (`password_digest`).

The Ruby ecosystem offers several serializer gems: `active_model_serializers`, `jsonapi-serializer` (née fast_jsonapi), `alba`, `blueprinter`, `panko_serializer`, `jbuilder`. Each brings a DSL, assumptions (for example, JSON:API wrapping), and a dependency on the Gemfile. The question is whether a 4-field serializer with no relations justifies any of that.

The panel reviewing this code will likely ask why there is no serializer gem. I want a written answer.

## Decision

Serializers are plain Ruby classes under `app/serializers/`. Each exposes a `.new(resource).as_json` interface so Rails' `render json:` picks them up automatically. No DSL, no gem. The file is small (under 15 lines) and the JSON shape is visible at a glance.

## Consequences

### Positivas
- Zero dependencies on the Gemfile for this concern.
- Fits the Sandy Metz sizing guidelines from CLAUDE.md (roughly 100 lines per class, 5 lines per method) with lots of headroom.
- The JSON shape is explicit, not produced by macros. Easier to grep, easier to reason about during security review.
- Works with existing Rails conventions (`as_json`, `render json:`).

### Negativas
- A future gem adoption is a small refactor (change the render site and rewrite each serializer in the gem's DSL).
- No free attribute inheritance. If several resources share fields, extracting a concern or a base class is manual work.
- No built-in N+1 detection. Not relevant today (no relations in the auth slice); may matter when `Borrowing` serializes nested `Book` data.

### Neutrales
- The choice is easy to reverse. Serializers are isolated, single-responsibility classes; swapping them out is a file-by-file operation.

## Alternatives considered

### Alternativa A: active_model_serializers
Rails-idiomatic but maintained slowly. Heavier than this payload needs. Skipped.

### Alternativa B: jsonapi-serializer
Performant, Netflix-backed. Assumes JSON:API wrapping (`data`, `attributes`, `type`, `id`), which is useful at scale but extra noise for a 4-field flat payload. Skipped until the API grows relationships that benefit from JSON:API.

### Alternativa C: alba
Modern, fast, DSL-driven. Attractive if we had many serializers. For one serializer with four fields, the DSL pays for itself only later.

### Alternativa D: jbuilder
A view-layer tool. Rails API mode has no view layer (see ADR-001). Not applicable.

## References
- `api/CLAUDE.md`, "Controller layer" section.
- `api/app/serializers/user_serializer.rb` (first instance).
- ADR-001 (API mode).
- ADR-003 (authentication; first caller of a serializer).
