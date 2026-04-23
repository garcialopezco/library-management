# ADR-015: Hide destructive affordances when a server invariant forbids the action

## Status
Accepted

## Date
2026-04-22

## Context

FR-BOOK-03 states that a book with active borrowings cannot be removed from the catalog: the server returns `422`. ADR-014 placed that guard on `Book#discard!`, so the invariant is authoritative on the API side.

The web slice for "Remove from catalog" shipped on `/books/:id` with the button always visible, relying on the server's `422` plus an inline `role="alert"` message to explain the rejection after the click. I defended that shape while writing the slice: the server is the authority, the client test suite covers the `422` branch, and a defensive race handler is needed anyway.

The live demo review changed my mind. A librarian opened a book with copies on loan, saw "Remove from catalog" as the final affordance on the page, clicked it through the confirmation, and only then received the rejection banner. The `ActiveBorrowingsPanel` directly above already listed the copies out and offered "Mark returned" on each row; the destructive button beside that panel read as a viable next step. The `422` was correct behavior but a bad user path: a guaranteed-to-fail click on an irreversible-sounding action is worse than an affordance that is not offered in the first place.

The information needed to preempt the click was already in the component's props. The `book` payload carries `available_copies` and `total_copies`, and the model invariant enforced by `Borrowings::Create` (decrement) and `Borrowings::Return` (increment) makes `available_copies < total_copies` equivalent to "at least one active borrowing exists". No extra fetch, no new query key.

The remaining open question during the pivot was whether to drop the client-side `422` handling. It stays: a librarian can load the page while `available == total`, a member can borrow before the click lands, and the server will still reject. The client hide is a UX call; the server stays the authority per ADR-014.

## Decision

`DangerZone` returns `null` when `book.available_copies < book.total_copies`. The librarian never sees the "Remove from catalog" affordance for a book with copies on loan. The `422` branch of the error handler stays in place as defensive code against the race described above.

The server-side guard (ADR-014) remains the source of truth for the invariant. The client-side hide is derived from the already-loaded `Book` payload and adds zero network cost.

## Consequences

### Positivas
- Librarians only see destructive affordances for actions that will succeed on the happy path. No dead click.
- `ActiveBorrowingsPanel` already shows the reason the book cannot be removed (the list of copies out); no redundant "cannot remove" message is needed in the Danger zone.
- Derivation is cheap: one comparison on an already-hydrated prop, no extra query, no extra TanStack Query key to invalidate.

### Negativas
- Logic duplication: the precondition lives on both the server (authoritative, in `Book#discard!` per ADR-014) and the client (UX hint). Kept acceptable because it is the smallest possible duplication (a single comparison expression) and the client is not the security boundary.
- A librarian who expects to delete a book and does not see the affordance may briefly wonder where it went. Mitigated by the `ActiveBorrowingsPanel` right above it, which states explicitly how many copies are out and who has them.

### Neutrales
- The `422` handling in `DangerZone` stays. It is unreachable on the common path now, but remains correct for the race case and for a librarian-with-stale-cache case.
- If a future slice adds more soft-deletable resources with their own preconditions, this ADR is the precedent to point at: hide the affordance client-side when the precondition is cheaply derivable from already-fetched data.

## Alternatives considered

### Alternativa A: always render the button, rely on the `422` (what shipped first)
The initial shape. Rejected in the demo review for the reasons described in Context: the click path is a dead end on the common case, and the `role="alert"` message lands after the commitment to act. Retained only as defensive race handling (see Decision).

### Alternativa B: render the button disabled with an inline explanation
Visible button in a disabled state plus a `aria-describedby` note along the lines of "Cannot remove while copies are on loan". Considered during the pivot. Rejected because the reason is already surfaced one block above in `ActiveBorrowingsPanel`, which lists the borrowers by name and offers "Mark returned" inline. A disabled-with-tooltip pattern earns its keep when the cause is hidden from the user; here it is not. Hiding is more honest than "look but don't touch".

## References
- `docs/FUNCTIONAL_REQUIREMENTS.md` FR-BOOK-03 (the `422` acceptance bullet).
- `docs/adr/0014-book-discard-guard-placement.md` (the server-side authority on the invariant).
- `docs/adr/0010-soft-delete-strategy.md` (soft-delete mechanism; `Book.kept` / `discard!`).
- `docs/adr/0007-frontend-state-management.md` (TanStack Query owns the `book` cache; the prop received by `DangerZone` is that cached payload).
- `web/src/features/books/DangerZone.tsx` (the component implementing the hide).
- `web/src/features/books/DangerZone.spec.tsx` (coverage for the hidden branch, visible branch, and the defensive `422` race branch).
- `web/CLAUDE.md` "How to help effectively" section (verify in the browser with DevTools; keyboard and mobile).
