# ADR-004: Authorization with Pundit policies

## Status
Accepted

## Date
2026-04-20

## Context

ADR-003 settled authentication (who you are). Authorization (what you can do) is a separate decision. The functional requirements demand four concrete rules:

- Only librarians add, edit, or retire books.
- Only librarians mark borrowings as returned.
- Members operate only on their own borrowings.
- Members see only their own borrowings when listing, even with history.

These rules apply across multiple controllers and endpoints. Scattering `if current_user.librarian?` through controllers would repeat the logic, couple authorization to HTTP plumbing, and make policy changes risky. The decision is how to centralize these checks in a way that is testable, readable, and mapped 1:1 to the requirements.

Rails does not ship authorization. The common options in 2026 are Pundit, CanCanCan, and Action Policy, plus hand-rolled alternatives.

## Decision

Authorization uses Pundit with one policy class per resource:

- `ApplicationPolicy` as the base, denying by default.
- `BookPolicy`: `index?` and `show?` allowed for any authenticated user; `create?`, `update?`, `destroy?` require `user.librarian?`.
- `BorrowingPolicy`: `create?` allowed when `user.member?` and the target borrowing belongs to that user; `return?` requires `user.librarian?`; `show?` allowed when the user owns the record or is a librarian.
- `BorrowingPolicy::Scope` narrows `index` queries: members see only their own borrowings, librarians see all.

Controllers call `authorize @resource` for single-record actions and `policy_scope(Resource)` for collections. A failed `authorize` raises `Pundit::NotAuthorizedError`, rescued globally to return `403 Forbidden` (or `404` for cross-user `show` to avoid leaking existence).

Every policy rule has a spec under `spec/policies/`.

## Consequences

### Positivas
- One file per resource makes the authorization surface easy to scan and audit.
- Policy specs read like a checklist of the authorization rules, which makes coverage trivially demonstrable in the code review.
- `policy_scope` solves "members see only their own" at the query level, so the controller never has to filter by `user_id` manually.
- Pundit is small, convention-driven, and widely known. No ramp-up cost for the panel.

### Negativas
- Adds one file per resource plus `ApplicationPolicy`. For a two-resource MVP that is three files, acceptable overhead.
- Each action has its own `?` method, which feels boilerplatey on resources with many verbs. Not an issue at this scale.

### Neutrales
- Policy logic lives outside the model. Someone coming from a "rich domain model" tradition might expect authorization on the model itself. Policies are the Rails-community consensus for this split.

## Alternatives considered

### CanCanCan
Single `Ability` class with declarative rules for every action across every resource. Discarded because the central `Ability` becomes a god class as resources grow and mixes rules that have nothing to do with each other. Pundit's per-resource policy files scale more cleanly and match how the FR-AUTHZ-* requirements are grouped by resource.

### Action Policy
Modern alternative from Evil Martians with namespaces, pre-checks, and reasons for denial. Discarded because its advantages over Pundit (composability, performance tracing, failure reasons) pay off on larger apps. At this scale the extra API surface is more complexity than benefit.

### Hand-rolled checks in controllers
`if current_user.librarian?` inline. Discarded because it couples authorization to HTTP concerns, duplicates logic across controllers, and forces authorization tests to go through request specs instead of isolated policy specs.

### Authorization on the model
Put `can_edit?(user)` methods on `Book` and `Borrowing` directly. Discarded because it mixes domain behavior with permission logic; the same model would end up with a method per action, and tests would have to stub `user` into model specs that should stay focused on invariants.

## References
- ADR-003 (authentication, provides `Current.user`).
- Pundit README (https://github.com/varvet/pundit).
