# User Story: Library Management System

## Why I am building this

I grew up in a small town where the public library was the quietest place I knew. I spent long afternoons there as a kid, borrowing whatever title caught my eye, and most of what I read before college came from that shelf. I am a software engineer now, and I wanted to give something back to the place that gave me so much time to think.

When I asked the librarians what they actually needed, the answer was surprisingly concrete: stop losing track of who has what. That is the problem this project solves.

## The library, today

The library serves a community of around 100 active members and holds roughly 500 titles. Two part-time librarians run it between them, rotating shifts. Everything, the catalog, the loans, the overdue list, lives in a single shared spreadsheet.

That spreadsheet is the source of every daily frustration:

- Two librarians editing at the same time overwrite each other's changes.
- Rows get deleted by accident and the history disappears with them.
- There is no fast way to answer "who has an overdue book?" without scrolling and filtering manually.
- Members have no way to check their own loans without calling the library.

No one is going to pay for a commercial library SaaS for a place this size. A small, self-hosted web app is enough, as long as it is reliable and easy to use on any browser.

## Main user story

> As a librarian at a small community library, I want a simple web system to register books and track loans, so that I can stop relying on a fragile spreadsheet and always know who has what and who is late returning it.

## Sub-stories

### As a librarian

- I want to register a new book with its title, author, genre, ISBN, and total copies, so the catalog reflects what is actually on the shelf.
- I want to edit a book's details when I find a typo or update the number of copies.
- I want to remove a book when it is no longer part of the collection.
- I want to mark a loan as returned when a member brings a book back, so the copy becomes available again.
- I want a dashboard that shows, at a glance, how many books we have, how many are out on loan, which are due today, and which members have overdue books.

### As a member

- I want to sign up and log in from any browser, so I can use the library from home.
- I want to search the catalog by title, author, or genre, so I can quickly find something to read.
- I want to borrow a book when a copy is available, without having to ask a librarian to write it down.
- I want to see my active loans, their due dates, and any overdue books, so I know what I owe the library and when.

## Why this story, framed this way

Three things I want the panel to take away from this story:

1. **The scope is small on purpose.** A community of 100 members and 500 titles does not need reservations, notifications, fines, or multi-tenancy. Every feature I chose to leave out (documented in `FUNCTIONAL_REQUIREMENTS.md`, section 13) maps to a problem this specific library does not have.
2. **The pain points drive the design.** The spreadsheet's real failures (concurrent edits, lost history, no overdue visibility) show up directly in the product: a proper data model, role-based access, and a dashboard that answers the one question librarians ask the most.
3. **The 14-day due date is non-negotiable.** It is a rule from the exercise, not a user request, so I treat it as a business invariant rather than a configurable setting. The user story does not spend words on it, but the model does.

The detailed acceptance criteria, business rules, and out-of-scope list live in `FUNCTIONAL_REQUIREMENTS.md`. This document stays intentionally short: it is the story I tell in the first slide of the presentation.
