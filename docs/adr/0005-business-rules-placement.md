# ADR-005: Business rules placement, fat models with service objects for multi-aggregate workflows

## Status
Accepted

## Date
2026-04-20

## Context

Rails does not prescribe where business rules should live, and in 2026 the community has not converged on a single answer. Two camps have coexisted for over a decade:

- **Fat models, Rails Way**: 37signals, Basecamp, DHH. Business rules live in Active Record classes. Rails 8's built-in authentication generator reinforces this, placing auth logic directly on the `User` model without a service layer.
- **Service objects, case-use-per-class**: Shopify, GitLab, Evil Martians. Business rules live in `app/services/` as plain Ruby objects with a single `call` method. Shopify's "Component-Based Rails" (with `packwerk`) goes further, treating services as the public interface of each component and models as implementation detail.

Both approaches scale well in their contexts. Fat models win on small and medium apps by avoiding boilerplate. Service objects win on large apps by making use cases explicit and testable in isolation.

What is new in 2026 is not one side winning, but a pragmatic middle ground that both camps accept: fat models for logic local to an aggregate, plus a small number of service objects for workflows that cross aggregate boundaries or require explicit transactions. The orchestration gems of the mid-2010s (interactor, dry-transaction, LightService, Trailblazer) did not displace plain POROs; their adoption is flat or shrinking.

This MVP has three non-trivial write workflows:

- **Signup**: one aggregate (`User`), trivial.
- **Borrow**: coordinates `User`, `Book`, and `Borrowing`; requires a transaction and invariants around availability and no duplicate active borrow.
- **Return**: coordinates `Borrowing` and `Book`; requires idempotency on a borrowing that is already returned.

Book CRUD, search, and dashboards are model-local concerns (scopes, class methods, queries) with no coordination across aggregates.

## Decision

Business rules follow a hybrid placement:

- **Models stay fat for what is local to the aggregate**: validations, scopes, derived attributes (`Borrowing#overdue?`, `Book#available?`), and simple read-only methods. Active Record is treated as an orchestration layer for a single aggregate, not as a dumb record.
- **Service objects own multi-aggregate workflows**: `Borrowings::Create` and `Borrowings::Return` live in `app/services/` as POROs with a single `call` class method. They own the transaction, the lock when relevant, and any side effects.
- **No service objects for simple CRUD, search, or dashboards**. Wrapping those would add a class that only delegates to Active Record without resolving a real concern.
- **No orchestration gems**. Plain POROs with explicit `ActiveRecord::Base.transaction` blocks are enough at this scale.

Naming convention: `<Resource>::<UseCase>` in the plural resource namespace (`Borrowings::Create`, `Borrowings::Return`). Each service has a spec under `spec/services/`.

## Consequences

### Positivas
- Model files stay focused on the data they represent. A method like `Book#borrow!` would touch three aggregates and misrepresent what `Book` is; moving it to `Borrowings::Create` names the use case honestly.
- Transactional workflows live in one place, which makes concurrency and invariant enforcement auditable in isolation.
- Service specs test the rule without loading request infrastructure, keeping the test pyramid healthy.
- Scales if the project grows: a new developer opens `app/services/` and sees the domain's verbs.

### Negativas
- Two places to look for logic (`app/models/` and `app/services/`). Requires a simple convention to avoid ambiguity; the one stated above covers it.
- One more directory in the tree.

### Neutrales
- Naming is a pick, not a derivation. `Borrowings::Create` vs `CreateBorrowing` vs `BorrowingCreator`: all three have adherents. The project picks one and stays consistent.

## Alternatives considered

### Fat models everywhere
Place `Borrowing.create_for(user:, book:)` as a class method on `Borrowing`, same for return. Defensible at this scale and used in production by many shops. Discarded because the coordination logic touches three aggregates and benefits from being named as a use case rather than buried as a class method on one of them. Model specs would also have to load more setup than the rule under test needs.

### Service objects everywhere
Wrap every controller action in a service class (`Books::Index`, `Books::Update`, `Books::Search`). Discarded as over-engineering: most of those services would do nothing more than call Active Record directly. The cost (extra indirection, extra file per action) outweighs the benefit (uniform shape) at this scale.

### Orchestration gems (interactor, dry-transaction, LightService, Trailblazer)
Provide DSLs for composable steps, failure paths, and dependency injection. Discarded because their value shows up on workflows with many steps or heavy composition. This project has two workflows with three to four steps each. POROs with explicit transaction blocks are more direct and require no ramp-up from the panel.

## References
- Rails 8.1 release notes, Authentication generator (shipped in 8.0).
- Shopify Engineering: "Deconstructing the Monolith" and the Component-Based Rails series.
- 37signals / DHH: "The Majestic Monolith" and Rails Way writings.
- ADR-001 through ADR-004.
