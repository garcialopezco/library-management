# ADR-010: Soft delete via in-house SoftDeletable concern

## Status
Accepted

## Date
2026-04-21

## Context

FR-BOOK-03 requires removing a book from the catalog without losing history: a deleted book must disappear from `GET /books` and `GET /books/:id` but remain reachable through historical borrowings (so a member who returns to the app still sees "I borrowed *Beloved* two months ago"). The user story reinforces the rule, explicitly calling out the pain point: *"rows get deleted by accident and the history disappears with them."*

A hard delete is out. That leaves a soft-delete flag, and two implementation paths in 2026:

1. **The `discard` gem** (`gem "discard"` in the Gemfile). Adds `discarded_at`, `kept`/`discarded` scopes, `discard!`/`undiscard!`, and a `default_scope` option. Well maintained, used in production at Shopify and GitLab-ish shops.
2. **A local concern** (`app/models/concerns/soft_deletable.rb`). The same three-liners as `discard`'s core: two scopes + one method. No gem, no DSL, no `default_scope` magic.

`Book` is the only resource in the MVP that uses soft delete. `User` is persisted with hard-delete semantics (no FR asks for a "deactivate user" flow); `Session` is opaque and destroyed on logout; `Borrowing` never gets deleted, only transitions to `returned`. At this scale the decision is: does one caller justify pulling in a gem for a 10-line pattern already spelled out in `api/CLAUDE.md`?

## Decision

Soft delete is implemented with an in-house concern at `app/models/concerns/soft_deletable.rb`, copied verbatim from the `api/CLAUDE.md` example:

```ruby
module SoftDeletable
  extend ActiveSupport::Concern

  included do
    scope :kept,      -> { where(discarded_at: nil) }
    scope :discarded, -> { where.not(discarded_at: nil) }
  end

  def discard!
    update!(discarded_at: Time.current)
  end
end
```

`Book` includes it and gains `Book.kept`, `Book.discarded`, and `book.discard!`. `BookPolicy::Scope#resolve` narrows every authenticated read to `scope.kept`, and `Api::V1::BooksController` uses `policy_scope(Book).find(params[:id])` so `show`, `update`, and `destroy` return `404 Not Found` for discarded rows, preserving history without leaking its existence.

No `default_scope`: scoping is explicit at the Pundit scope level and at the controller finder. This keeps borrowings-of-discarded-books reachable later without fighting a hidden global filter.

## Consequences

### Positivas
- Zero new gem dependencies for a one-caller concern.
- The entire soft-delete surface is 11 lines of Ruby; its behavior is traceable by reading the concern and its spec.
- Easy to add to other models later by `include SoftDeletable` plus a migration with `discarded_at:datetime`. The shared spec is reusable.
- No `default_scope`, so the future Borrowings slice can still reach `Book.unscoped.find(id)` when serializing a returned borrowing whose book was later discarded (FR-BORROW-07).
- `Book.kept.find(id)` is the boring Rails idiom; new contributors read it without looking up a gem's API.

### Negativas
- If a second model ever needs soft delete with extra features (bulk `discard_all`, custom timestamp column name, per-record reason), the in-house concern may grow. At that point reconsidering `discard` or extracting a richer concern is a small refactor.
- `undiscard!` is deliberately absent because FR §13 explicitly lists "reactivation of soft-deleted books" as out of scope for the MVP. When that requirement appears, adding it to the concern is one method.

### Neutrales
- Spec coverage is written once (`spec/models/concerns/soft_deletable_spec.rb`) and exercised through the first adopter (`Book`). Future adopters can reuse the same spec pattern.

## Scope bounds

The soft-delete feature itself lands with this slice. One acceptance bullet from FR-BOOK-03 is deferred:

- **"A book with active borrowings cannot be removed: 422."** The rule requires the `Borrowing` model to exist; it lands with the Borrowings slice, where `Borrowings` controllers and services already own the transactional lookup. A request spec for the 422 case lives there, not here.

### 2026-04-22 amendment: bullet closed by ADR-014

The deferred bullet is closed by `docs/adr/0014-book-discard-guard-placement.md`. The rule lives on `Book#discard!` (override + `super`) rather than on a hook in `SoftDeletable`; this concern stays 11 lines as originally shipped. If a second soft-deletable model arrives and needs its own discard-time invariant, the migration path to an `ensure_discardable!` hook on the concern is described in ADR-014.

## Alternatives considered

### Alternativa A: the `discard` gem
Mature, documented, well-known. Ships `discard_all`, `undiscard`, and concern-like module. The gem is eight files and one dependency for what, in this project, is three public methods on one model. Rejected on the YAGNI axis: if the scope were three or more soft-deletable resources, the gem would pull its weight. At one, the local concern is indistinguishable in behavior and smaller in blast radius.

### Alternativa B: hard delete + audit table
Move every deleted row into a `discarded_books` shadow table. Preserves history, hides discarded from the live table. Rejected because borrowings already point at `books` by FK; a shadow table would force a FK rewrite or a union view, which is bigger than the problem. Also the concern keeps one row of truth, which is easier to reason about.

### Alternativa C: `default_scope { where(discarded_at: nil) }`
One-line solution that hides discarded rows globally. Rejected because FR-BORROW-07 explicitly requires reading discarded books when serializing a borrowing history ("each borrowing includes book data… even if the book is soft-deleted"). A global default scope would force `Book.unscoped` in the borrowings query, which is the classic "fighting the default" smell. Explicit `Book.kept` wins.

### Alternativa D: `acts_as_paranoid` / paranoia gem
Older paranoid-delete gem. Installs a `default_scope` by default and overrides `destroy`. Rejected for the same reason as Alternativa C plus the ergonomic cost: overriding `destroy` semantics on all models fights Rails' contract of "destroy deletes".

## References
- `docs/FUNCTIONAL_REQUIREMENTS.md` FR-BOOK-03 (soft delete requirement) and §13 (out of scope).
- `docs/library_management_user_story.md` (the "rows get deleted and history disappears" pain point).
- `api/CLAUDE.md`, "Concerns" section (the example concern code).
- `api/app/models/concerns/soft_deletable.rb` (first and only implementation).
- `api/app/models/book.rb` (first adopter).
- `api/spec/models/concerns/soft_deletable_spec.rb`.
- ADR-004 (Pundit; `BookPolicy::Scope` applies `kept` for authenticated reads).
- ADR-005 (business rules placement; Book CRUD stays model-local, which makes the concern the right home for `discard!`).
