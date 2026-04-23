# ADR-016: Borrow/loan wording split between member UI and librarian operational UI

## Status
Accepted

## Date
2026-04-22

## Context

While polishing `BorrowPanel` on `/books/:id`, we audited every user-facing string in `web/src/` that refers to a member having a book out. A grep returned an inconsistent picture:

- Member-facing views lean on `loan` / `loans` / `on loan`. `BookCard.tsx:27` and `42`, `BookCover.tsx:23`, and most of `MemberDashboardView.tsx` (the "Your loans" heading at line 81, the empty-state copy at lines 22 and 49, the loading copy at line 122, the subtitle at line 50) use the `loan` family. Roughly eight strings.
- Librarian-facing operational views lean on `borrowings`. `ActiveBorrowingsPanel.tsx` uses "Active borrowings" as its heading and "Loading active borrowings..." in the pending state. `LibrarianDashboardView.tsx:79` uses the hint "Active borrowings right now". Roughly four strings.
- The verb is consistently `borrow`. The borrow button on `BorrowPanel.tsx`, the past-participle `Borrowed` on confirmation and card labels, and the empty-state "Head to the catalog to borrow a book" all agree. TanStack Query keys (`"borrowings"`), the `Borrowing` model, the mutation hook `useCreateBorrowing`, and the `/api/v1/borrowings` endpoint also use the `borrow` root but as the domain noun.

Three strings break the split outright:

- `MemberDashboardView.tsx:87` renders `aria-label="Filter borrowings"` inside a section titled "Your loans". A screen reader reading the tab list would announce "Filter borrowings" while the visible heading above it says "Your loans".
- `LibrarianDashboardView.tsx:79` pairs a stat tile labeled "On loan" with the hint "Active borrowings right now". The label and hint come from the same tile and disagree on the noun.
- `LibrarianDashboardView.tsx:72` labels a stat tile "Total books" whose value is `Book.total_copies_sum` (see `api/app/models/book.rb:17`), the sum of `total_copies` across kept books. The field name is a documented inventory count per `docs/FUNCTIONAL_REQUIREMENTS.md:253` ("Counts physical copies in the inventory, not distinct titles; parallels `total_borrowed`"), but the UI label reads as a title count. For a seeded catalog the tile showed "Total books: 61" against a books index that returned 29 titles, which is the same value expressed at two different units.

The dominant pattern in the codebase matches the convention used in digital-lending apps (OverDrive / Libby, Amazon Kindle, Apple Books, Google Play Books) and in most public-library OPACs: `borrow` as the imperative verb the reader clicks, `loan` / `loans` as the member-facing noun for what a member has out, `on loan` as the state of a copy, and `borrowing` / `borrowings` as the operational noun used inside library-management-system interfaces and reports. In this product the member and librarian audiences correspond directly to those two registers: members see reading-room copy, librarians see registry panels that list borrowers by name next to "Mark returned" buttons.

## Decision

Adopt the split as the official taxonomy for user-facing copy in `web/src/`:

- **Verb** — `borrow`. Used in buttons, imperatives, past-participle confirmations, and mutation-hook names.
- **Member noun** — `loan` / `loans`. Used in headings, filter labels, empty-state copy, CTA links, and card labels inside views members reach (member dashboard, book catalog, book detail outside the librarian-only panels).
- **State of a copy** — `on loan`. Used wherever a book copy currently out is described.
- **Librarian operational noun** — `borrowing` / `borrowings`. Used in registry-style librarian panels and dashboards: the "Active borrowings" panel on `/books/:id`, internal hints, operational counts in the librarian overview.
- **API and domain layer** — unchanged. `/api/v1/borrowings`, the `Borrowing` Active Record model, the `BorrowingSerializer`, the `borrowings` TanStack Query keys, the `createBorrowing` hook, and every other identifier-shaped use of the `borrow` root stay. This ADR governs user-facing copy and ARIA labels, not the data layer.

A companion principle applies to the third mismatch above: **a label names what it counts**. When the serialized field is a copy-count (`total_books = Book.total_copies_sum`, `total_borrowed = Borrowing.active.count`), the UI label for that value says "copies", not "books". "Books" is a title-count term; using it on a copy-count tile misleads the reader.

The three mismatched strings are fixed as part of the refactor that accompanies this ADR:

- `MemberDashboardView.tsx:87` → `aria-label="Filter loans"`.
- `LibrarianDashboardView.tsx:79` → hint rephrased to align with the "On loan" label it sits under.
- `LibrarianDashboardView.tsx:72` → label `"Total books"` becomes `"Total copies"`. The hint stays `"Across the whole catalog"`; the label now names the unit, so the hint only needs to describe scope. The API field stays `total_books` per the FR; this is a presentation-edge rename only.

From here on, any new user-facing copy follows the split and the name-what-you-count principle.

## Consequences

### Positivas
- Member-facing views read with a single voice; no more "Filter borrowings" under a "Your loans" heading.
- Librarian operational panels keep the registry flavor ("Active borrowings", "X copies out") that reads correctly for their audience and matches the operational tone the Stitch mockups used.
- The split matches conventional digital-library UX, so the taxonomy does not need to be learned by anyone who has used a modern lending app.

### Negativas
- A reviewer editing copy needs to know which register they are in. A careless edit inside `MemberDashboardView` could regress to "borrowings" again. The split is not invisible.
- The presentation-layer noun diverges from the API noun. An engineer reading a payload with a field called `borrowing` and then writing copy has to remember to render it as "loan" in member contexts.

### Neutrales
- Query keys, model names, serializer keys, hook names, and route paths stay on `borrow` / `borrowing`. The divergence is a one-way translation at the presentation edge only.
- The member-facing route that used to live at `/my-borrowings` was collapsed into `/dashboard` in commit `93c27d9`; the route path itself is no longer user-visible, so the split has nothing to say about it.

## References
- `web/src/features/borrowings/BorrowPanel.tsx` (verb `borrow`, past-participle `Borrowed`, post-success CTA governed by this ADR).
- `web/src/features/books/BookCard.tsx`, `web/src/features/books/BookCover.tsx` (member noun `on loan`).
- `web/src/features/dashboard/MemberDashboardView.tsx` (member noun; one fix applied alongside this ADR).
- `web/src/features/borrowings/ActiveBorrowingsPanel.tsx` (librarian operational noun).
- `web/src/features/dashboard/LibrarianDashboardView.tsx` (librarian operational noun; one fix applied alongside this ADR).
- `api/app/models/borrowing.rb`, `api/app/controllers/api/v1/borrowings_controller.rb`, `api/app/serializers/borrowing_serializer.rb` (domain layer, unchanged).
- `docs/DESIGN.md` ("warm, direct voice" guidance that the member register follows).
