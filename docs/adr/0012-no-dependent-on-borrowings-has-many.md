# ADR-012: No `dependent` option on `has_many :borrowings`

## Status
Accepted

## Date
2026-04-22

## Context

Slice 05 introduces `Borrowing` and the inverse associations `User#borrowings` and `Book#borrowings`. The slice doc proposed declaring both with `dependent: :restrict_with_error`, copying a defensive idiom common in greenfield Rails apps that want to "guard the parent from being deleted while children exist".

Two facts about this codebase make that default the wrong fit.

First, `Book` uses soft delete via the `SoftDeletable` concern (ADR-010). The catalog removal flow is `book.discard!`, which calls `update!(discarded_at: Time.current)`. The MVP does not call `Book#destroy` from any controller, service, seed, or rake task. `dependent: :restrict_with_error` only fires on `destroy` / `destroy!`; it has no effect on `discard!`. Declaring it on `Book#borrowings` promises a guard for a code path the application never executes.

Second, `User` has no destroy endpoint. The MVP scope (`docs/FUNCTIONAL_REQUIREMENTS.md` §13) does not include a "delete account" or "deactivate member" feature. The only User mutations in the API are signup and password update; there is no path that calls `User#destroy`. The `dependent` option here is defense-in-depth for a hypothetical operation that the slice neither builds nor needs.

The stronger pattern at play is FR-BORROW-07 (the borrowing history must survive a book being soft-deleted) and FR-BOOK-03. The actual mechanisms that satisfy these are independent of any AR `dependent` option:

- `discard!` does not touch the `borrowings` rows; the historical data stays intact.
- `Borrowing#book` uses `belongs_to :book` without a `kept` filter, so a discarded book still loads when serializing a member's history.
- The PostgreSQL FK on `borrowings.book_id` (and `borrowings.user_id`) with `null: false` and `foreign_key: true` rejects an accidental hard delete of a parent that has children. PG raises `ActiveRecord::InvalidForeignKey` before any Ruby-level callback runs.

So the question is whether to keep a Ruby-level `:restrict_with_error` declaration that translates the FK violation into a friendlier `errors.add` message. For a code path the application does not execute, that translation never runs. Keeping the option as documentation is misleading: a future reader sees `dependent: :restrict_with_error` and infers "this app guards parent destroys", which is wrong because the app never destroys these parents.

## Decision

`User#borrowings` and `Book#borrowings` declare `has_many :borrowings` with no `dependent` option. The borrowing history is protected by the combination of soft delete (for `Book`), the absence of a destroy endpoint (for `User`), and the database-level foreign key constraints (for any code path that bypasses both).

If a future slice adds a hard-delete flow for either resource, the `dependent` decision is taken at that point, alongside the spec that proves the chosen behavior. Reactivation of soft-deleted books and account deletion are both currently out of MVP scope (`docs/FUNCTIONAL_REQUIREMENTS.md` §13).

## Consequences

### Positivas
- The model code matches the actual flows. A reader of `User` or `Book` does not infer protections for code paths that do not exist.
- One fewer Ruby-level callback per parent destroy attempt. The DB FK is the single source of truth for "you cannot orphan a borrowing".
- When a future slice adds a destroy flow, the decision (cascade, restrict with a custom message, soft-delete the parent, archive the children) is made deliberately and tested explicitly, not inherited from a slice doc default.

### Negativas
- A developer who calls `Book#destroy` directly from the Rails console (bypassing `discard!`) gets a raw `ActiveRecord::InvalidForeignKey` instead of a validation-style error. The exception is loud and clear, and the operation is not a supported one in the MVP. This is a console-only concern.
- The model class no longer self-documents the relationship's destroy semantics. The compensating documentation lives in this ADR and in ADR-010 (soft delete strategy).

### Neutrales
- No spec changes. There were no specs asserting `dependent: :restrict_with_error` because the protected code path was never exercised.
- No migration changes. The FK + `null: false` constraints already in place provide the DB-level guarantee.

## Alternatives considered

### Alternativa A: keep `dependent: :restrict_with_error` on both
The slice doc default. Rejected because it documents a guard for a code path neither `Book` nor `User` exposes. Promises behavior the app does not exhibit.

### Alternativa B: keep on `User`, drop on `Book`
Rationale: `User` might one day get an account-deletion endpoint, and the option is cheap defense-in-depth. Rejected on YAGNI grounds. When that endpoint exists, the spec for it should drive the dependent decision; the right answer is probably to soft-delete the user (preserving their borrowing history) rather than to block deletion outright. Pre-committing to `:restrict_with_error` now constrains the future design without justification.

### Alternativa C: `dependent: :destroy` on both
Cascade-delete the borrowings when the parent is destroyed. Rejected because it directly contradicts FR-BORROW-07 (history must survive parent removal). Listing it for completeness.

### Alternativa D: `dependent: :nullify`
Set `borrowings.book_id` (or `user_id`) to NULL when the parent is destroyed. Rejected for two reasons. The columns are `null: false` at the DB level, so the nullify would fail with a NOT NULL violation. And even if the columns were nullable, an orphaned borrowing carries no useful information; FR-BORROW-07 wants the borrowing to keep pointing at the (soft-deleted) book.

## References

- `docs/FUNCTIONAL_REQUIREMENTS.md` FR-BORROW-07 (history survives soft delete), FR-BOOK-03 (catalog removal preserves history), §13 (out of scope: account deletion, book reactivation).
- `docs/adr/0010-soft-delete-strategy.md` (soft delete via `SoftDeletable`; `Book` is the only adopter).
- `docs/adr/0006-concurrency-on-borrow.md` (FK constraints as the source of truth for borrowing invariants; same philosophy applies here).
- `api/app/models/user.rb`, `api/app/models/book.rb` (the inverse associations).
- `api/db/migrate/20260422033751_create_borrowings.rb` (FK + `null: false` on `user_id` and `book_id`).
