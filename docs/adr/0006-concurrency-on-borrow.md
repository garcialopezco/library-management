# ADR-006: Concurrency strategy for borrow on limited copies

## Status
Accepted

## Date
2026-04-20

## Context

The borrow workflow has two concurrency-sensitive invariants:

1. `available_copies` on a book never goes negative. Two members requesting the last copy at nearly the same time must result in exactly one successful borrow.
2. A member never has two active borrowings of the same book simultaneously. A double-click, a retried request, or two concurrent tabs must not create a second active borrowing for the same `(user, book)` pair.

Both invariants can be violated by naive application code that reads state, evaluates a condition in Ruby, and writes back. Between the read and the write, another request can interleave and both requests can pass their checks on stale data.

The decision is how to enforce these invariants in a way that holds regardless of request timing, network retries, or future code paths that touch the same data without going through the same service.

## Decision

Both invariants are enforced at the database layer. The service coordinates the write, but the guarantee does not depend on the service being the only writer.

### Atomic decrement with conditional WHERE

`Borrowings::Create` decrements `available_copies` using a single conditional UPDATE, not a read-then-write pair:

```ruby
ActiveRecord::Base.transaction do
  rows = Book.where(id: book.id)
             .where("available_copies > 0")
             .update_all("available_copies = available_copies - 1")
  raise NoCopiesAvailable if rows.zero?
  Borrowing.create!(user: user, book: book)
end
```

Two concurrent requests racing for the last copy both issue the same UPDATE. The database serializes the writes; exactly one of them matches `available_copies > 0` and updates a row. The other gets `rows = 0` and the service returns `422`.

### Database constraints as the source of truth

- `CHECK (available_copies >= 0)` on `books`. Any future code path that tries to decrement past zero is rejected by the database, independently of whether it uses the service.
- Partial unique index on `borrowings (user_id, book_id) WHERE returned_at IS NULL`. A concurrent second insert for the same `(user, book)` pair while a previous borrowing is still active raises `ActiveRecord::RecordNotUnique`, which the service translates to `422`.

### Transaction wrapping

The decrement and the insert live inside the same transaction. If the insert fails (for example, due to the partial unique index), the decrement rolls back and no copy is "lost" to a phantom borrow.

## Consequences

### Positivas
- Invariants are enforced by the database, not by the service. A future workflow that touches `available_copies` or creates a borrowing cannot bypass the protection by accident.
- No row-level lock is held across the transaction. Concurrent reads on `books` are not blocked.
- The service code is short: one conditional UPDATE, one INSERT, one transaction.
- Recovery from the two race conditions is explicit: `rows == 0` for no stock, `RecordNotUnique` for duplicate active borrow. Both map to `422` with clear messages.

### Negativas
- Invariant enforcement is split across two places: the service translates DB errors to HTTP responses, and the DB owns the rules. A reader has to look at both the migration and the service to see the full picture.
- The partial unique index is Postgres-specific syntax. Portable to MySQL 8 with equivalent functional index; not portable to older engines.
- `RecordNotUnique` handling has to be deliberate; swallowing it silently would make the bug invisible.

### Neutrales
- The approach relies on the database to serialize conflicting writes. That is exactly what relational engines are designed to do, so this is not a trade-off in any meaningful sense, but it is worth stating for readers who expect application-level locking.

## Alternatives considered

### Pessimistic lock with `SELECT ... FOR UPDATE`
Lock the book row at read time, check availability in Ruby, decrement, commit. Reads like straightforward procedural code. Discarded because it holds a row lock for the duration of the transaction, blocks concurrent readers of the same book, and leaves the invariant in Ruby rather than the database. A future workflow that skips the lock would silently bypass the protection.

### Optimistic locking with `lock_version`
Add a `lock_version` column; on write, Rails raises `StaleObjectError` if the row changed since the read. Wrap the workflow in a retry loop. Discarded because it requires retry logic, degrades under sustained contention (retry amplification), and still leaves the invariant in Ruby.

### Application-level mutex (Ruby `Mutex` or Redis lock)
Serialize borrow requests through a lock in the application layer. Discarded because a Ruby mutex is per-process and does not cross workers or servers, and a Redis lock adds an external dependency that the project does not otherwise need. The database already provides the serialization guarantee for free.

## References
- ADR-005 (service objects own the workflow; this ADR describes how the services enforce invariants).
- Rails API documentation for `update_all`, `transaction`, and `ActiveRecord::RecordNotUnique`.
- PostgreSQL documentation on partial indexes and CHECK constraints.
