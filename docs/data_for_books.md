# Seed scenarios

Contract for the demo database. The seed files (`api/db/seeds/`) are authoritative for the actual data; this document captures the intent and the scenarios each row covers.

Run a fresh seed:

```bash
cd api
bin/rails db:reset   # drops, recreates, migrates, seeds
```

---

## Users

| Role      | Count | Emails                                    | Password      |
|-----------|-------|-------------------------------------------|---------------|
| Librarian | 2     | `librarian1@demo.com`, `librarian2@demo.com` | `password123` |
| Member    | 12    | `member01@demo.com` … `member12@demo.com` | `password123` |

---

## Books

30 titles across 6 genres. ISBNs validated against Open Library so cover images load at:

```
https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg
```

### Catalog summary

| Genre          | Titles | Total copies |
|----------------|--------|--------------|
| Fiction        | 5      | 10           |
| Non-fiction    | 5      | 12           |
| Science Fiction| 5      | 11           |
| Biography      | 5      | 8            |
| History        | 5      | 7            |
| Children's     | 5      | 14           |
| **Total**      | **30** | **62**       |

One title (Neuromancer) is soft-deleted on seed to demonstrate FR-BOOK-03: it disappears from the catalog but its borrowing history survives.

### Scenario coverage

- FR-BOOK-03: soft-deleted Neuromancer (Science Fiction) has a historical borrowing under member01.
- FR-BORROW-02: at least one book is fully booked out (`available_copies = 0`) after borrowings seed.
- FR-DASH-LIB-01: 5-day and 15-day overdue borrowings, one severe 30-day outlier seeded for dashboard overdue panel.
- FR-DASH-MEM-01: every member has at least one borrowing so the member dashboard is non-empty.

---

## Borrowings

29 borrowings: 18 active, 11 returned. Every `due_date` and `borrowed_at` is relative to `Time.current` at seed time, so the overdue / due-today counts stay correct across runs.

| Scenario                    | What is seeded                                                               |
|-----------------------------|------------------------------------------------------------------------------|
| Canonical overdue (5 days)  | Several members with `due_date = 5.days.ago`                                |
| Canonical overdue (15 days) | Several members with `due_date = 15.days.ago`                               |
| Severe outlier (30 days)    | One member with `due_date = 30.days.ago`, used to stress-test overdue panel |
| Due today                   | One or two borrowings with `due_date = Date.current.end_of_day`             |
| Re-borrow same title        | Member borrows and returns a title, then borrows it again                    |
| Popular title trail         | Multiple members borrowing the same high-copy title at different times       |
| Fully booked out            | One book reaches `available_copies = 0`                                     |
| Discarded book history      | Historical borrowing attached to soft-deleted Neuromancer                   |

---

## Adding books manually (via the UI or API)

Use these two real titles when demoing book creation. ISBNs are verified against Open Library; covers load automatically.

### 1. The Name of the Wind

| Field         | Value                             |
|---------------|-----------------------------------|
| Title         | The Name of the Wind              |
| Author        | Patrick Rothfuss                  |
| Genre         | Fiction                           |
| ISBN          | `9780756404741`                   |
| Total copies  | (your choice, e.g. 2)            |
| Cover preview | https://covers.openlibrary.org/b/isbn/9780756404741-L.jpg |

### 2. Born a Crime

| Field         | Value                             |
|---------------|-----------------------------------|
| Title         | Born a Crime                      |
| Author        | Trevor Noah                       |
| Genre         | Biography                         |
| ISBN          | `9780399588174`                   |
| Total copies  | (your choice, e.g. 2)            |
| Cover preview | https://covers.openlibrary.org/b/isbn/9780399588174-L.jpg |

---

## Idempotency

All seed files use `find_or_initialize_by(isbn:)` for books and `find_or_initialize_by(email_address:)` for users. Running `db:seed` on an already-seeded database is safe and reproduces the same state. Rows not declared in the seed files are removed so the demo stays deterministic.
