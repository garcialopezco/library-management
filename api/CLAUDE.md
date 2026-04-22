# CLAUDE.md — Library Management API

> **What this file is.** The operating manual Claude Code reads before doing any work in this repository. It encodes the conventions, invariants, and anti-patterns that apply to every task, every PR, and every commit. It is deliberately short and specific; when a rule is here, it is binding.
>
> **Audience.** Claude Code first, human collaborators second. Both should be able to onboard from this file in under ten minutes.
>
> **Maintenance.** Living document. Update it whenever an ADR is accepted, a convention changes, or a pattern emerges from real work. Outdated rules are worse than no rules.

## Table of contents

1. [Project overview](#project-overview)
2. [Canonical sources](#canonical-sources)
3. [Core philosophy](#core-philosophy)
4. [Golden rules](#golden-rules)
5. [Anti-patterns](#anti-patterns)
6. [Testing](#testing)
7. [Model layer](#model-layer)
8. [Service layer](#service-layer)
9. [Controller layer](#controller-layer)
10. [Code quality](#code-quality)
11. [Database](#database-postgresql)
12. [Rails conventions](#rails-conventions)
13. [Business invariants](#business-invariants)
14. [Git](#git)
15. [Writing style](#writing-style)
16. [Security](#security)
17. [Scope boundaries](#scope-boundaries)
18. [Documentation expectations](#documentation-expectations)
19. [How to help effectively](#how-to-help-effectively)

---

## Project overview

Ruby on Rails **API-only** backend (`rails new --api`) paired with a separate React frontend. Community library scale: ~500 titles, ~100 members, 2 part-time librarians. Every commit should stand up to senior scrutiny.

Optimize for **clarity, defensibility, and honesty** over cleverness. A dull, well-tested implementation beats a clever, under-tested one every time.

### API-only implications

This is not a full Rails application. Work in this repo assumes:

- `ApplicationController < ActionController::API`. No `ActionController::Base`, no cookies-based sessions, no flash, no asset pipeline, no ERB views, no helpers.
- **All responses are JSON**, shaped by serializers under `app/serializers/`. No views, no `.html.erb`, no Jbuilder unless explicitly adopted via ADR.
- **Authentication is token-based.** Sessions and CSRF protection (in the Rails view sense) do not apply; token handling, expiration, and revocation are the backend's responsibility.
- **Forms live on the frontend.** Rails receives JSON payloads and validates them; there is no `new`/`edit` rendering on the server.
- **No system specs here.** End-to-end flow testing lives in the frontend codebase; this repo stops at request specs.
- CORS is an active configuration concern (see Security).

## Canonical sources

These documents are the source of truth; this file defers to them on anything beyond its own scope.

| Document                                | Purpose                                                               |
|-----------------------------------------|-----------------------------------------------------------------------|
| `docs/library_management_user_story.md` | User story and scenario narrative.                                    |
| `docs/FUNCTIONAL_REQUIREMENTS.md`       | Atomic, testable FR catalog with traceability to the PDF.             |
| `docs/adr/`                             | Architectural decisions with context, trade-offs, and alternatives.   |

## Core philosophy

### Architecture stance (decided, non-negotiable)

- **Fat Models, Thin Controllers.** Domain-local behavior lives in models; controllers only orchestrate.
- **Narrow Service Layer for multi-aggregate workflows.** When an operation coordinates two or more aggregates inside a transaction (for example, creating a borrowing touches `User`, `Book`, and `Borrowing` and must enforce invariants atomically), place it under `app/services/` as a PORO with a single `call` entry point. For single-model CRUD, search, formatting, or reads that do not cross aggregates, stay in the model layer (Forms, Queries, Presenters under `app/models/`).
- **Models ≠ ActiveRecord.** Use POROs for domain concepts that do not need persistence.
- **Single Responsibility.** Each class does one thing.

### Design principles
- **SOLID**, especially Single Responsibility and Dependency Inversion.
- **Sandy Metz guidelines** (soft targets): ~100 lines per class, ~5 lines per method, ~4 parameters. Not laws; signals to split.
- **Tell, Don't Ask.** Objects perform actions; they do not expose state for callers to interpret.
- **Law of Demeter.** `user.city`, not `user.address.city`.
- **Composition over inheritance.** Prefer mixins (`concerns`) and delegation over deep hierarchies.

## Golden rules

1. **TDD per feature.** Red → Green → Refactor. The failing spec is written first; it is visible in the git log.
2. **Every requirement has a spec.** Organize the suite so each FR is traceable to a concrete spec.
3. **ADRs for any non-trivial decision.** Decide in writing, then code. Template in `docs/adr/`.
4. **Small commits with Conventional Commits prefix.** `feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `style`, `perf`.
5. **Document decisions in ADRs as they happen**, not at the end. Post-hoc rationalization is visible in the git log.
6. **Business invariants are enforced at the model layer.** UI and controller validation are conveniences, never guarantees.

## Anti-patterns

These are rejected outright. Do not propose them without updating this file and an ADR first.

- **Service objects as a catchall.** `app/services/` is reserved for workflows that coordinate multiple aggregates inside a transaction. A service like `Books::Index`, `Books::Search`, or `Users::Create` is over-engineering; put that logic on the model or controller.
- **Non-RESTful controller actions** (`mark_as_returned!`, `bulk_update`, `activate`). Create a new controller instead.
- **Over-engineering.** No DI containers, abstract repositories, or multi-layer interactors.
- **Gold-plating.** If a feature is not in `FUNCTIONAL_REQUIREMENTS.md`, do not build it. Ask first if one seems worth adding.
- **Backward-compat shims.** This is a greenfield project.
- **Callbacks carrying business logic or external calls.** See "Callbacks policy" below.
- **Comments that describe WHAT.** Only comment the WHY when non-obvious.
- **Generic names.** Avoid `data`, `info`, `helper`, `Manager`, `Utils`, `Processor`.
- **Silent rescues.** Errors should fail fast, loudly.
- **Seeds that require manual tweaking.** Seeds must be idempotent and produce a demo-ready state.

## Testing

The PDF states: *"Spec files should be included for all the requirements above."* Treat it as literal.

### Tools
- **RSpec** as the only test framework (`rails new -T`).
- **FactoryBot** for object creation. No fixtures.
- **Shoulda Matchers** for concise validation and association specs.
- **SimpleCov** for coverage. Target ≥ 85% on business logic.
- **Faker** for realistic seeds and spec data.
- **Bullet** in development and test to surface N+1 queries.

### Process
- **Red → Green → Refactor** per feature.
- Test **behavior**, not implementation. Good: `it "rejects a borrow when no copies are available"`. Bad: `it "calls the check_availability method"`.
- One assertion focus per example.
- Use `let` lazily; `let!` only when setup must run before each example.
- Prefer `build` over `create` when persistence is not needed.

### Structure

Given / When / Then, with blank lines separating phases:

```ruby
describe "#can_borrow?" do
  context "when the book has available copies" do
    it "returns true" do
      # Given
      book = build(:book, available_copies: 2)

      # When
      result = book.can_borrow?

      # Then
      expect(result).to be true
    end
  end
end
```

### Spec types
- **Model specs** for validations, associations, scopes, and domain-local behavior. Most business logic lives here.
- **Service specs** under `spec/services/` for multi-aggregate workflows. Assert the transaction, the invariant enforcement, and the error translation; not the HTTP surface.
- **Request specs** for API endpoints, payload shape, and status codes. This is the end-to-end layer for this repo.
- **System / feature specs**: do not apply here. UI-level end-to-end testing lives in the frontend codebase.

### Clock control
`ActiveSupport::Testing::TimeHelpers` is included globally in `spec/rails_helper.rb`. Clock-dependent specs use the block form of `travel_to` with **relative arithmetic only**:

```ruby
travel_to Date.current.beginning_of_day + 12.hours do
  # midday of today; safe for day-based assertions, no DST edge cases
end

travel_to(Date.current.end_of_day - 1.hour) do
  # near the end of the local day; exposes UTC-vs-zone bugs
end
```

Do not hardcode calendar dates (`Date.new(2026, 4, 21)`) or name the timezone (`Time.zone.local(2026, 4, 21, 23, 0)`, `-05:00`). Fixtures are relative to the frozen moment: `Time.current`, `1.day.ago`, `1.day.from_now`. The test encodes "the query classifies rows according to the configured zone", not a specific zone. No `after { travel_back }` is needed; `TimeHelpers` registers its own cleanup.

### Required edge cases
- Duplicate simultaneous borrow by the same member for the same book.
- Borrow attempted when `available_copies = 0`.
- Return of a borrow that is already returned.
- Member hitting librarian-only endpoints (expect 403, never 404 leaking existence).
- Search with no results.
- Unauthenticated access to protected endpoints.

### Concurrency
The "two members hit the last copy at the same time" race is covered by a dedicated spec. The strategy (DB-level constraint, row lock, or transaction retry) is documented in the corresponding ADR.

## Model layer

This is where most of the domain code lives. Forms, Queries, Presenters, and domain POROs live here alongside ActiveRecord models. Multi-aggregate workflows are the exception and live under `app/services/` (see the Service layer section below).

### Organization

```
app/models/
├── concerns/          # Shared behavior mixins
├── borrowings/        # Namespaced domain helpers if needed
├── forms/             # Form objects (non-AR)
├── queries/           # Query objects
└── presenters/        # Serialization and formatting helpers
```

### Domain POROs

For business logic that does not belong to a specific AR model.

```ruby
class Borrowings::OverdueReport
  def initialize(relation = Borrowing.active)
    @relation = relation
  end

  def call
    @relation.where("due_date < ?", Date.current)
  end
end
```

### Form objects

Less common in API mode (the frontend owns form UX), but still useful for multi-model signup flows, complex payload validation, or endpoints that accept nested parameters. When a plain model validation is sufficient, prefer the model.

```ruby
class RegistrationForm
  include ActiveModel::Model

  attr_accessor :email, :password, :password_confirmation

  validates :email, presence: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, confirmation: true
end
```

### Query objects

For complex scopes, reusable queries, or queries that span models.

```ruby
class Books::SearchQuery
  def initialize(relation = Book.kept)
    @relation = relation
  end

  def call(title: nil, author: nil, genre: nil)
    scope = @relation
    scope = scope.where("title ILIKE ?", "%#{title}%") if title.present?
    scope = scope.where("author ILIKE ?", "%#{author}%") if author.present?
    scope = scope.where("LOWER(genre) = ?", genre.downcase) if genre.present?
    scope
  end
end
```

### Presenters / decorators

For JSON-shape logic, formatting, or computed fields that do not belong on the model. In API mode these often collaborate with serializers: the presenter encapsulates rules (`overdue?`, `status_label`), the serializer composes the response payload.

```ruby
class BorrowingPresenter < SimpleDelegator
  def overdue?
    active? && due_date < Date.current
  end

  def status_label
    return "Returned" if returned_at?
    overdue? ? "Overdue" : "Active"
  end
end
```

### Concerns

For genuinely shared behavior across multiple models.

```ruby
module SoftDeletable
  extend ActiveSupport::Concern

  included do
    scope :kept,      -> { where(discarded_at: nil) }
    scope :discarded, -> { where.not(discarded_at: nil) }
  end

  def discard!
    update!(discarded_at: Time.current)
  end
end
```

### Callbacks policy

| Usage                                                   | Verdict     |
|---------------------------------------------------------|-------------|
| Lifecycle setup (`before_validation`, `after_initialize`) | Allowed   |
| Simple side effects (`after_create` setting defaults)    | Sparingly  |
| Business logic, external API calls, complex operations   | Never      |

Anything in the "Never" column lives in explicit methods invoked from controllers, services, or jobs.

## Service layer

A small, narrow directory for workflows that coordinate two or more aggregates inside an explicit transaction. The MVP has two such workflows: creating a borrowing and returning one. Everything else stays in the model layer.

### Organization

```
app/services/
└── borrowings/
    ├── create.rb     # Borrowings::Create
    └── return.rb     # Borrowings::Return
```

### Conventions

- Namespace: `<Resource>::<UseCase>` in the plural resource namespace.
- Entry point: a class method `self.call(...)` that delegates to an instance `call`.
- Owns the `ActiveRecord::Base.transaction` block, the invariant enforcement, and the translation of DB errors to domain errors.
- No DSL, no gems (no `dry-transaction`, no `interactor`). Plain POROs with explicit Ruby.
- Specs live under `spec/services/` and test the service in isolation, not through controllers.

### Shape

```ruby
class Borrowings::Create
  def self.call(user:, book:)
    new(user: user, book: book).call
  end

  def initialize(user:, book:)
    @user = user
    @book = book
  end

  def call
    ActiveRecord::Base.transaction do
      rows = Book.where(id: @book.id)
                 .where("available_copies > 0")
                 .update_all("available_copies = available_copies - 1")
      raise NoCopiesAvailable if rows.zero?
      Borrowing.create!(user: @user, book: @book)
    end
  end

  class NoCopiesAvailable < StandardError; end
end
```

## Controller layer

Controllers are plumbing. Keep them boring.

### Principles
- **Thin controllers.** 5 to 8 lines per action.
- **RESTful only (API subset)**: `index`, `show`, `create`, `update`, `destroy`. `new` and `edit` do not apply in API mode (no server-side form rendering).
- **Need another action?** Create another controller. Marking a return is `Api::V1::ReturnsController#create`, not a custom action on borrowings.
- **Inherit from `ActionController::API`** via `ApplicationController`. Do not pull in view-layer concerns.

### Pattern

```ruby
class Api::V1::BooksController < ApplicationController
  def create
    book = Book.new(book_params)

    if book.save
      render json: BookSerializer.new(book), status: :created
    else
      render json: { errors: book.errors.full_messages }, status: :unprocessable_entity
    end
  end

  private

  def book_params
    params.require(:book).permit(:title, :author, :genre, :isbn, :total_copies)
  end
end
```

Serializers live under `app/serializers/`. They own response-body shape.

## Code quality

### Linting
- **RuboCop** configured. No offenses on commit; disables require an inline reason.
- **Brakeman** reports no High or Critical warnings.
- Both run before every commit.

### Sizing (Sandy Metz, soft)
- ~100 lines per class.
- ~5 lines per method.
- ~4 parameters per method; beyond that, accept a value object or keyword hash.

Signals, not hard fails. Exceeding them is a prompt to split or document why.

### Conventions
- Early returns and guard clauses over deeply nested `if`.
- Constants for magic numbers and strings (`BORROWING_DURATION_DAYS = 14`).
- No commented-out code.

### Naming
- Methods: verb phrases (`calculate_total`, `send_notification`).
- Predicates end with `?` (`active?`, `overdue?`).
- Dangerous methods (raise on failure) end with `!` (`save!`, `discard!`).
- Classes are nouns (`Book`, `Borrowing`, `BorrowingPresenter`).
- Descriptive over short: `available_copies`, not `copies`.

## Database (PostgreSQL)

### Migrations
- Small and reversible.
- `null: false` and `default:` wherever applicable.
- Foreign keys with `foreign_key: true`.
- Indexes on foreign keys and any column used in `where`.
- DB-level constraints for true invariants (partial unique indexes, check constraints).

```ruby
class CreateBorrowings < ActiveRecord::Migration[8.1]
  def change
    create_table :borrowings do |t|
      t.references :user, null: false, foreign_key: true
      t.references :book, null: false, foreign_key: true
      t.datetime :borrowed_at, null: false
      t.datetime :due_date,    null: false
      t.datetime :returned_at

      t.timestamps
    end

    add_index :borrowings, :due_date
    add_index :borrowings, [:user_id, :book_id],
              unique: true,
              where: "returned_at IS NULL",
              name: "idx_unique_active_borrowing_per_user_book"
  end
end
```

### Queries
- `scope` for reusable query fragments.
- `includes`, `preload`, `eager_load` to kill N+1.
- `find_each` for batch iteration.
- Complex or long-running queries go in Query Objects under `app/models/queries/`.

## Rails conventions

- Convention over configuration. When in doubt, follow the Rails Way.
- **RESTful routing** with `resources`. Because this is API mode, route with `only: [:index, :show, :create, :update, :destroy]` to avoid generating routes for `new` and `edit`.
- Nest resources only when genuinely logical (`/members/:id/borrowings` for librarian views).
- Namespace for versioning: `namespace :api do namespace :v1 do ... end end`.
- Environments used correctly; secrets only from environment variables (`Rails.application.credentials` or ENV).
- No view layer, no helpers, no asset pipeline. If a generator produces one of these, delete it.

## Business invariants

Domain invariants. Enforced at the model layer, covered by explicit specs.

1. `due_date = borrowed_at + 14 days`. Fixed, not configurable.
2. A member cannot have two active borrowings of the same book simultaneously (unique partial index + model validation).
3. Borrow fails if `available_copies = 0`.
4. Only librarians can modify the catalog (create, edit, delete books).
5. Only librarians can mark a borrow as returned.
6. Returning a book makes the copy available again immediately.
7. Public signup creates only `member` accounts; librarians are provisioned via `db:seed`.
8. A member's borrowing history survives a book being soft-deleted.

## Git

### Commits
- Imperative mood: `feat: add borrow endpoint with availability check`.
- Conventional Commits prefix required.
- Body (optional) explains WHY, not WHAT.
- Small and focused. Commit early, commit often.

### TDD visibility
- `test:` commits precede `feat:` commits, or a single commit explicitly states test-first in its message.

### Branches
- Work on `main` unless a feature genuinely warrants a branch. No branch ceremony on a solo short-timeline project.

### Before committing
- `bundle exec rspec` passes.
- `bundle exec rubocop` passes.
- Review your own diff.

### Never
- Force push to `main`.
- Skip hooks with `--no-verify`.
- Commit secrets, `.env` files, or large binaries.

## Writing style

Applies to READMEs, ADRs, comments, commit messages, `GENAI.md`, user-facing copy, and every doc in `docs/`:

- **No em dashes** (`—` or `--`). Commas, semicolons, periods, or parentheses instead.
- **No empty adjectives** ("cutting-edge", "world-class", "robust", "seamless").
- **First person singular** or impersonal. Never "we" in a solo project.
- **Active voice** over passive.
- **Short sentences.** Split anything that needs two commas and two subordinate clauses.
- User-facing copy is warm and direct: "My books", "Return book". Avoid "Manage your borrowings pipeline".

## Security

- **Strong params** on every controller accepting input.
- **Policies** (or equivalent) enforce role-based access on the server. The frontend is not a security boundary.
- **No secrets in the repo.** `.env.example` with variable names only.
- **Validate at boundaries.** Trust internal code, validate external input.
- **Mass assignment safety**: request bodies never control `user_id`, `role`, or ownership-critical fields.
- **CORS** locked down to known origins in production config. Permit only the known frontend origins; no wildcard in production.
- **Token handling**: tokens have an explicit expiration and revocation path. Tokens are never logged, never leaked in error responses.
- **Error responses never expose stack traces, SQL, or internal class names** in production.

## Scope boundaries

Out of scope for this MVP (see `docs/FUNCTIONAL_REQUIREMENTS.md` section 13):

- Email or SMS notifications for due or overdue borrows.
- Reservations of currently-borrowed books.
- Fines or late fees.
- Public catalog without authentication.
- CSV or Excel import/export.
- Additional roles beyond `librarian` and `member`.
- Multi-tenancy.
- API-based creation of librarians (seed only).
- Optimistic locking on book edits (transactions suffice for this MVP).
- Reactivation of soft-deleted books.
- Advanced pagination and sorting.

If a request arrives outside this list, **stop and confirm** before implementing.

## Documentation expectations

- `README.md` at project root: setup, demo credentials, stack summary, architecture diagram (Mermaid), links to ADRs.
- `docs/adr/NNNN-<slug>.md`: one ADR per significant decision, Michael Nygard format.

## How to help effectively

### Before coding
1. Check `docs/FUNCTIONAL_REQUIREMENTS.md` to confirm the feature is in scope.
2. Check `docs/adr/` for any decisions that constrain the approach.
3. Write the failing spec first.

### While coding
4. Implement at the model layer first. Reach for Forms, Queries, or Presenters under `app/models/` when needed. Use `app/services/` only when an operation coordinates multiple aggregates inside a single transaction.
5. Keep controllers at 5 to 8 lines per action, RESTful only. A new custom action means a new controller.
6. Make it work, make it right, make it fast, in that order.

### Before committing
7. `bundle exec rspec` and `bundle exec rubocop` both pass.
8. Draft or update an ADR if a non-trivial decision was made.
9. Commit with a Conventional Commits prefix.

**When in doubt**: prefer clarity over cleverness, prefer asking over assuming, prefer fewer lines over more.

---

*This file is maintained alongside the code. When a rule here stops reflecting reality, update the rule before the next commit lands. A stale operating manual is worse than none.*
