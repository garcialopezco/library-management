# ADR-014: Book discard guard placement

## Status
Accepted

## Date
2026-04-22

## Context

FR-BOOK-03 lists three acceptance bullets for catalog removal. Two are already in place: `DELETE /api/v1/books/:id` soft-deletes on the happy path (ADR-010), and `BookPolicy` restricts the action to librarians (ADR-004). The third bullet is still open:

> A book with active borrowings cannot be removed: the request is rejected with `422`.

ADR-010 deferred this bullet to the Borrowings slice ("the rule requires the `Borrowing` model to exist; a request spec for the 422 case lives there, not here"). The Borrowings slice shipped without the guard. Today `Api::V1::BooksController#destroy` calls `book.discard!` with no invariant check, so the endpoint returns `204` even when a member has the book out on loan. The frontend cannot distinguish "delete accepted" from "delete refused because of active loans"; in practice a librarian can soft-delete a book that members still physically hold, which is exactly the inconsistency FR-BOOK-03 exists to prevent.

The placement rule (ADR-005) puts domain invariants on the model by default; services are reserved for multi-aggregate transactions. The discard guard only mutates `Book` and only reads `Borrowing` counts, so the service layer is not the right home. That narrows the design to two reasonable shapes, both model-layer: keep the rule on `Book` directly (override `discard!`), or push it to a hook method inside the `SoftDeletable` concern. A third shape (a metaprogrammed DSL in the concern) and a fourth (a controller-level check) are cheaper to describe and reject than to implement, so they are listed for completeness in the alternatives section.

Two facts tilt the scale toward keeping the rule on `Book`. First, the predicate is domain-specific: it filters by `borrowings.active`, not by "any associated records". FR-BORROW-07 requires that returned borrowings survive the discard, so a generic "block if any child exists" rule is wrong. Second, `Book` is the only soft-deletable model in the MVP. Introducing a hook in the concern before a second adopter exists is premature abstraction (the "don't abstract until the third time" rule from `api/CLAUDE.md`).

## Decision

`Book#discard!` is overridden on the model and calls `super`:

```ruby
def discard!
  if borrowings.active.exists?
    errors.add(:base, "Cannot remove a book with active borrowings")
    raise ActiveRecord::RecordInvalid.new(self)
  end

  super
end
```

`SoftDeletable` is not modified. The concern stays at 11 lines with no hook points. `Api::V1::BooksController#destroy` is not modified either: `ActiveRecord::RecordInvalid` bubbles to the rescue hub in `ApplicationController`, which already renders `422` with `{ errors: [...] }`.

The simplicity is the reason for the choice. One invariant, one method, zero new abstractions. If and when a second soft-deletable model arrives and needs its own discard-time rule, the invariant check is promoted to a hook method in the concern (Alternative B below). That is the point at which the "third time" threshold for extracting shared shape is met; until then, keeping the rule local to `Book` is the smaller and more honest design.

## Consequences

### Positivas
- One invariant, one place. A reader looking at `Book` finds the rule next to the associations it references.
- `SoftDeletable` stays a mechanism, not a policy. No class-level mutable state, no hook indirection, no DSL.
- Controller and policy are unchanged. The rescue hub already renders `422`, so no new plumbing.
- The error copy is hand-written (`"Cannot remove a book with active borrowings"`), not auto-generated from an association name.

### Negativas
- The concern does not advertise extensibility. A contributor who wants to know "where do discard-time invariants live" has to grep or know to open `Book`.
- Adding a second soft-deletable model with its own discard rule requires a concern-level refactor (small, but non-zero) rather than a one-line override of an existing hook.

### Neutrales
- No migration, no schema change.
- No public API change beyond the new `422` response body that FR-BOOK-03 mandates.
- `SoftDeletable` specs unchanged. The new behavior is covered by `Book` model specs directly.

## Alternatives considered

### Alternativa A: override `Book#discard!` with `super` (chosen)
Described above. Shortest, model-local, no abstraction introduced before a second caller exists.

### Alternativa B: hook method in `SoftDeletable`

```ruby
module SoftDeletable
  extend ActiveSupport::Concern

  included do
    scope :kept,      -> { where(discarded_at: nil) }
    scope :discarded, -> { where.not(discarded_at: nil) }
  end

  def discard!
    ensure_discardable!
    update!(discarded_at: Time.current)
  end

  private

  def ensure_discardable!
    # default: no-op; subclasses override to add errors and raise
  end
end
```

`Book` overrides `ensure_discardable!` to perform the `borrowings.active.exists?` check. The concern advertises an extension point; models opt into their own rules without touching the core `discard!` path.

Rejected for now on YAGNI grounds. There is exactly one soft-deletable model in the MVP, so the hook has one caller and the extension point carries zero caller benefit today. The refactor cost from Alternative A to Alternative B is low (move two lines from `Book#discard!` into `Book#ensure_discardable!`, add the hook definition to the concern); the reverse move (rolling back an unused hook) is a cost paid by every future reader of the concern until the second adopter lands. When a second soft-deletable model arrives with its own discard rule, this is the shape adopted at that point, and this ADR is the pointer that makes the migration boring.

### Alternativa C: metaprogrammed DSL in the concern

```ruby
class_methods do
  def discard_blocks_when(*relations)
    @discard_blocking_relations = relations
  end
end

# In Book:
has_many :active_borrowings, -> { active }, class_name: "Borrowing"
discard_blocks_when :active_borrowings
```

Rejected for three reasons. The predicate in this project is a filtered subset (`borrowings.active`), not a whole relation; supporting both forms inflates the DSL. Auto-generating the error message produces awkward copy (`"Cannot remove book with active_borrowings"`), inconsistent with the hand-written register used elsewhere (`"No copies available"`, `"Not authorized"`). The mutable class-level state carries subclassing and autoload gotchas for no caller this slice has.

### Alternativa D: guard in `Api::V1::BooksController#destroy`
Check `book.borrowings.active.exists?` before `book.discard!`. Rejected because it violates the model-layer invariant rule from `api/CLAUDE.md` ("Business invariants are enforced at the model layer. UI and controller validation are conveniences, never guarantees."). The same `book.discard!` call from a seed, a rake task, or the Rails console would silently bypass the rule.

## References

- `docs/FUNCTIONAL_REQUIREMENTS.md` FR-BOOK-03 (the 422 acceptance bullet), FR-BORROW-07 (returned borrowings survive discard).
- `docs/adr/0005-business-rules-placement.md` (invariants live on the model by default; services only for multi-aggregate transactions).
- `docs/adr/0010-soft-delete-strategy.md` (soft delete mechanism; Scope bounds section deferred this bullet, now closed).
- `docs/adr/0012-no-dependent-on-borrowings-has-many.md` (wider philosophy: DB FK as the source of truth for orphan prevention; domain policies at the model).
- `api/CLAUDE.md` golden rule 6 ("Business invariants are enforced at the model layer").
- `api/app/models/book.rb`, `api/app/models/concerns/soft_deletable.rb`, `api/app/controllers/api/v1/books_controller.rb`.
- `docs/adr/0015-hide-destructive-affordance-when-server-invariant-forbids.md` (frontend counterpart: the web `DangerZone` hides the "Remove from catalog" button when this invariant would reject the action; the `422` branch stays as defensive race handling).
