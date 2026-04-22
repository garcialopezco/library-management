# Seed Scenarios

Single source of truth for what `bin/rails db:seed` produces in a demo database. Any deviation between this document and `db/seeds/*.rb` is a bug in one of them; the seed files are authoritative for the data, this document is authoritative for intent.

## Goals

- Cover every scenario required by `docs/FUNCTIONAL_REQUIREMENTS.md` §15 (MVP "done" criteria), plus extra variety so every dashboard panel and empty state looks populated during the panel walkthrough.
- Produce identical scenarios on any day of the year: all dates are relative to `Time.current`, not calendar constants.
- Stay deterministic: rerunning `db:seed` reconciles users, books, and borrowings to their declared lists and removes anything else.

## Users (`db/seeds/users.rb`)

All demo users share the password `password123`. The password lives in `users.rb` as `DEMO_PASSWORD`. The `users.rb` seed is authoritative: it upserts the declared users and deletes any user not in the list, cascading through their sessions and borrowings first.

| Email                    | Role      | Name              |
|--------------------------|-----------|-------------------|
| `librarian1@demo.com`    | librarian | María García      |
| `librarian2@demo.com`    | librarian | John Smith        |
| `member01@demo.com`      | member    | Juan Martínez     |
| `member02@demo.com`      | member    | Mary Johnson      |
| `member03@demo.com`      | member    | Carlos Rodríguez  |
| `member04@demo.com`      | member    | Robert Williams   |
| `member05@demo.com`      | member    | Ana López         |
| `member06@demo.com`      | member    | Jennifer Brown    |
| `member07@demo.com`      | member    | Luis Hernández    |
| `member08@demo.com`      | member    | Michael Davis     |
| `member09@demo.com`      | member    | Carmen Sánchez    |
| `member10@demo.com`      | member    | Jessica Miller    |
| `member11@demo.com`      | member    | Miguel Pérez      |
| `member12@demo.com`      | member    | Sarah Wilson      |

Every member has at least one active borrowing; most also have at least one returned row, so no member dashboard or history tab is ever empty.

| Member      | Active | Returned | Notes                                           |
|-------------|-------:|---------:|-------------------------------------------------|
| `member01`  | 3      | 2        | Most active member; **2 overdue** (LoTR + A People's History re-borrow). |
| `member02`  | 1      | 1        | 15-day overdue (canonical §15), plus a History returned. |
| `member03`  | 1      | 2        | Includes the historical borrowing on the discarded Neuromancer. |
| `member04`  | 1      | 1        | Returned Sapiens 15 days ago.                   |
| `member05`  | 2      | 0        | Severe 30-day overdue + due today.              |
| `member06`  | 2      | 0        | Due today + due soon (Pragmatic Programmer).    |
| `member07`  | 1      | 1        |                                                 |
| `member08`  | 1      | 1        | Biography due soon + Einstein returned.         |
| `member09`  | 2      | 0        | Science Fiction double (Foundation + Dune).     |
| `member10`  | 1      | 1        | Postwar due soon + 1491 returned.               |
| `member11`  | 2      | 1        |                                                 |
| `member12`  | 1      | 1        | I, Robot due soon + Harry Potter returned.      |

## Books (`db/seeds/books.rb`)

30 titles across 6 genres, 5 per genre. ISBNs are real (verified against Open Library) so the frontend can render covers at `https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg`. The `books.rb` seed is authoritative: it upserts the declared books and deletes any book not in the list, cascading through their borrowings first.

Flags on book entries:

| Flag         | Effect                                       | Used by                                      |
|--------------|----------------------------------------------|----------------------------------------------|
| `discarded`  | Calls `book.discard!` to soft-delete the row | `Neuromancer` (ISBN `9780441569595`)         |

The `available_copies = 0` scenario for FR-BORROW-02 is not a flag. It emerges from the borrowings seed: *The Pragmatic Programmer* has `total_copies: 2` and receives two active borrowings, so reconciliation sets `available_copies = 0` naturally.

## Borrowings (`db/seeds/borrowings.rb`)

The borrowings seed is authoritative. On every run it:

1. Wipes the borrowings table (`Borrowing.delete_all`).
2. Creates every row declared in `BORROWING_SEEDS` with dates computed from the offsets.
3. Reconciles `books.available_copies` for every book: `available_copies = max(total_copies - active_borrowings, 0)`.

Wiping upfront keeps the seed consistent when the same `(user, book)` pair appears twice (for example, the re-borrow scenario on *A People's History*).

### Active borrowings (18)

| Member              | Book                          | Genre           | `due_offset_days` | Scenario                       |
|---------------------|-------------------------------|-----------------|-------------------|--------------------------------|
| `member01@demo.com` | The Lord of the Rings         | Fiction         | -5                | **§15 canonical 5-day overdue**|
| `member02@demo.com` | A Game of Thrones             | Fiction         | -15               | **§15 canonical 15-day overdue**|
| `member01@demo.com` | A People's History            | History         | -8                | **Re-borrow**: second overdue for member01 |
| `member03@demo.com` | One Hundred Years of Solitude | Fiction         | -2                | Short overdue                  |
| `member04@demo.com` | The House of the Spirits      | Fiction         | -1                | Just overdue                   |
| `member05@demo.com` | Steve Jobs                    | Biography       | -30               | **Severe outlier (30 days)**   |
| `member05@demo.com` | The Labyrinth of Solitude     | Non-fiction     | 0                 | Due today                      |
| `member06@demo.com` | Sapiens                       | Non-fiction     | 0                 | Due today                      |
| `member07@demo.com` | Thinking, Fast and Slow       | Non-fiction     | +1                | Due tomorrow                   |
| `member09@demo.com` | Foundation                    | Science Fiction | +2                | Due soon                       |
| `member06@demo.com` | The Pragmatic Programmer      | Non-fiction     | +3                | Forces book to `available_copies = 0` |
| `member01@demo.com` | Charlotte's Web               | Children's      | +4                | Due soon                       |
| `member11@demo.com` | The Pragmatic Programmer      | Non-fiction     | +5                | Second copy of the same book   |
| `member09@demo.com` | Dune                          | Science Fiction | +6                | Due soon                       |
| `member08@demo.com` | The Diary of a Young Girl     | Biography       | +8                | Gives member08 an active row   |
| `member10@demo.com` | Postwar                       | History         | +9                | Gives member10 an active row   |
| `member11@demo.com` | I Am Malala                   | Biography       | +10               | Due later                      |
| `member12@demo.com` | I, Robot                      | Science Fiction | +11               | Gives member12 an active row   |

### Returned borrowings (11)

| Member              | Book                          | Genre           | `due_offset_days` | `returned_offset_days` | Scenario                     |
|---------------------|-------------------------------|-----------------|-------------------|------------------------|------------------------------|
| `member01@demo.com` | A People's History            | History         | -35               | -30                    | Historical half of the re-borrow pair |
| `member01@demo.com` | Matilda                       | Children's      | -16               | -10                    | Long-settled return          |
| `member02@demo.com` | The Silk Roads                | History         | -6                | -5                     | Returned 1 day late          |
| `member03@demo.com` | Sapiens                       | Non-fiction     | -46               | -40                    | Oldest return (circulation depth) |
| `member04@demo.com` | Sapiens                       | Non-fiction     | -21               | -15                    | Second Sapiens turnover      |
| `member07@demo.com` | Long Walk to Freedom          | Biography       | -21               | -25                    | Returned early (before due)  |
| `member08@demo.com` | Einstein                      | Biography       | -11               | -10                    | member08's only activity     |
| `member11@demo.com` | Dune                          | Science Fiction | -6                | -3                     | Recent return                |
| `member12@demo.com` | Harry Potter                  | Children's      | -1                | -1                     | Returned on due date         |
| `member10@demo.com` | 1491                          | History         | -12               | -5                     | Gives member10 a history row |
| `member03@demo.com` | Neuromancer (discarded)       | Science Fiction | -20               | -14                    | **Historical on a soft-deleted book** |

### Scenario coverage checklist

- **§15 requirements**
  - 2 librarians + 12 members with `password123`: yes.
  - 30 books across 6 genres: yes.
  - ≥ 1 book with `available_copies = 0`: yes (Pragmatic Programmer, 2/2 out).
  - ≥ 1 soft-deleted book with historical borrowing: yes (Neuromancer + member03 returned row).
  - 2 overdue (5-day + 15-day): yes (member01 LoTR, member02 GoT). Plus 4 extra overdue for texture.
  - 2 due today: yes.
  - 3 active within the loan window at different offsets: yes (rows at +1, +2, +3, +4, +5, +6, +8, +9, +10, +11).
  - ≥ 4 returned: yes (11).
  - Total ≥ 11 borrowings across ≥ 6 members: **29 across all 12 members**.
- **Demo extras beyond §15**
  - Member with multiple overdue (`overdue_count = 2` in librarian dashboard): member01.
  - Severe overdue outlier (30 days): member05 on *Steve Jobs*.
  - Re-borrow of the same book by the same member (returned + active on *A People's History*): proves the FR-BORROW-03 interpretation that a member can borrow again after returning.
  - Circulation history on a popular title (*Sapiens* with 2 returned rows from different members plus 1 active).
  - All 6 genres present in active borrowings (Fiction ×4, Non-fiction ×5, History ×2, Science Fiction ×3, Biography ×3, Children's ×1).
  - Every member has at least one active borrowing, so no member dashboard is ever empty.
  - Dashboard-state variety: members with single active / multiple active / multiple overdue / mixed active + history.
  - A returned row with `returned_at` slightly after `due_date` (*Silk Roads*, 1 day late), so historical overdueness is visible even on returned entries.
  - A returned row with `returned_at` before `due_date` (*Long Walk to Freedom*, returned 4 days early).

### How offsets become real dates

Given `due_offset_days = d` and the Borrowing constant `BORROWING_DURATION_DAYS = 14`:

```
borrowed_at = Time.current - (14 - d).days
due_date    = borrowed_at + 14.days    # = Time.current + d.days
returned_at = returned_offset_days ? Time.current + returned_offset_days.days : nil
```

A `due_offset_days: -5` always means "due date is 5 days before now", no matter what day you run the seed.

For re-borrow pairs (same `(user, book)` appearing with and without `returned_offset_days`), keep the chronology strict: the active row's `borrowed_at` must be later than the historical row's `returned_at`. Violating this makes the narrative nonsense ("member re-borrowed without returning first").

## Running the seed

```bash
cd api
bin/rails db:seed
```

The seed is safe to run on a database that already has application data: every file (users, books, borrowings) reconciles to its declared list and removes anything else. Rerunning on any day reproduces the scenarios in the tables above.

## Maintaining this document

Update this file in the same commit that changes `db/seeds/*.rb`. If the seed scenarios drift from this table, the demo loses its contract.
