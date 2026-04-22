# Seeds a deterministic mix of borrowings so the demo shows every dashboard
# state at a glance: multiple severity levels of overdue, due today, due soon,
# returned, historical circulation of a popular title, a re-borrow of the
# same book by the same member, and a historical borrowing on a soft-deleted
# book.
#
# All dates are relative to Time.current, so running this seed any day of the
# year reproduces the same scenarios. The seed wipes the borrowings table at
# the start and recreates every row, so rerunning never accumulates drift.
#
# The scenario catalog lives in api/docs/seed_scenarios.md; that file is the
# single source of truth for demo expectations.

BORROWING_SEEDS = [
  # --- Overdue active (drives the "members with overdue" panel) ---
  # Canonical §15 pair (5-day and 15-day):
  { member: "member01@demo.com", isbn: "9780618640157", due_offset_days: -5  }, # LoTR (Fiction)
  { member: "member02@demo.com", isbn: "9780553381689", due_offset_days: -15 }, # GoT (Fiction)
  # Re-borrow: member01 returned A People's History, then took it out again.
  # Puts member01 at overdue_count = 2 in the librarian dashboard.
  { member: "member01@demo.com", isbn: "9780062397348", due_offset_days: -8  }, # A People's History (History)
  # Extra overdue rows for texture:
  { member: "member03@demo.com", isbn: "9780060883287", due_offset_days: -2  }, # 100 Years (Fiction)
  { member: "member04@demo.com", isbn: "9781501117015", due_offset_days: -1  }, # House of Spirits (Fiction)
  # Severe outlier (30 days overdue):
  { member: "member05@demo.com", isbn: "9781451648539", due_offset_days: -30 }, # Steve Jobs (Biography)

  # --- Due today (strict `<` against Date.current keeps these out of overdue) ---
  { member: "member05@demo.com", isbn: "9780802150424", due_offset_days: 0   }, # Labyrinth (Non-fiction)
  { member: "member06@demo.com", isbn: "9780062316097", due_offset_days: 0   }, # Sapiens (Non-fiction)

  # --- Due within the loan window, spread across the remaining genres ---
  { member: "member07@demo.com", isbn: "9780374533557", due_offset_days: 1   }, # Thinking, Fast and Slow (Non-fiction)
  { member: "member09@demo.com", isbn: "9780553293357", due_offset_days: 2   }, # Foundation (Science Fiction)
  { member: "member09@demo.com", isbn: "9780441172719", due_offset_days: 6   }, # Dune (Science Fiction)
  { member: "member01@demo.com", isbn: "9780064400558", due_offset_days: 4   }, # Charlotte's Web (Children's)
  { member: "member08@demo.com", isbn: "9780553577129", due_offset_days: 8   }, # The Diary of a Young Girl (Biography)
  { member: "member10@demo.com", isbn: "9780143037750", due_offset_days: 9   }, # Postwar (History)
  { member: "member11@demo.com", isbn: "9780316322409", due_offset_days: 10  }, # I Am Malala (Biography)
  { member: "member12@demo.com", isbn: "9780553294385", due_offset_days: 11  }, # I, Robot (Science Fiction)
  # Two active copies of The Pragmatic Programmer (total_copies: 2) so the
  # book legitimately drops to available_copies = 0 (FR-BORROW-02 demo).
  { member: "member06@demo.com", isbn: "9780135957059", due_offset_days: 3   },
  { member: "member11@demo.com", isbn: "9780135957059", due_offset_days: 5   },

  # --- Returned (history depth, repeat-borrow setup, discarded-book history) ---
  # member01's historical A People's History, returned 30 days ago. Paired
  # with the active overdue row above (borrowed 22 days ago) to showcase
  # re-borrow after return; dates are strictly chronological.
  { member: "member01@demo.com", isbn: "9780062397348", due_offset_days: -35, returned_offset_days: -30 },
  # Sapiens circulation: two different members returned it recently.
  { member: "member03@demo.com", isbn: "9780062316097", due_offset_days: -46, returned_offset_days: -40 },
  { member: "member04@demo.com", isbn: "9780062316097", due_offset_days: -21, returned_offset_days: -15 },
  # History genre turnover:
  { member: "member02@demo.com", isbn: "9781101946329", due_offset_days: -6,  returned_offset_days: -5  }, # Silk Roads
  # Biography turnover:
  { member: "member07@demo.com", isbn: "9780316548182", due_offset_days: -21, returned_offset_days: -25 }, # Long Walk to Freedom (returned 25 days ago, before due)
  { member: "member08@demo.com", isbn: "9780743264747", due_offset_days: -11, returned_offset_days: -10 }, # Einstein
  # Returned near the due date:
  { member: "member11@demo.com", isbn: "9780441172719", due_offset_days: -6,  returned_offset_days: -3  }, # Dune
  { member: "member12@demo.com", isbn: "9780439708180", due_offset_days: -1,  returned_offset_days: -1  }, # Harry Potter
  { member: "member01@demo.com", isbn: "9780142410370", due_offset_days: -16, returned_offset_days: -10 }, # Matilda
  { member: "member10@demo.com", isbn: "9781400032051", due_offset_days: -12, returned_offset_days: -5  }, # 1491 (member10's history anchor)
  # Historical borrowing on the soft-deleted Neuromancer: proves FR-BORROW-07
  # (member history survives FR-BOOK-03 discard).
  { member: "member03@demo.com", isbn: "9780441569595", due_offset_days: -20, returned_offset_days: -14 }
].freeze

def seed_borrowing(member:, isbn:, due_offset_days:, returned_offset_days: nil)
  user = User.find_by!(email_address: member)
  book = Book.unscoped.find_by!(isbn: isbn)

  borrowed_at = Time.current - (Borrowing::BORROWING_DURATION_DAYS - due_offset_days).days
  due_date    = borrowed_at + Borrowing::BORROWING_DURATION_DAYS.days
  returned_at = returned_offset_days ? Time.current + returned_offset_days.days : nil

  Borrowing.create!(
    user: user,
    book: book,
    borrowed_at: borrowed_at,
    due_date: due_date,
    returned_at: returned_at
  )
end

def reconcile_available_copies
  Book.unscoped.find_each do |book|
    active_count = book.borrowings.where(returned_at: nil).count
    expected = [ book.total_copies - active_count, 0 ].max
    book.update_column(:available_copies, expected) unless book.available_copies == expected
  end
end

# Start from an empty borrowings table so the seed can declare multiple rows
# per (user, book) pair (needed for re-borrow scenarios) without fighting the
# partial unique index or relying on find-by-composite-key upserts.
Borrowing.delete_all
BORROWING_SEEDS.each { |attrs| seed_borrowing(**attrs) }
reconcile_available_copies

puts "Seeded #{Borrowing.count} borrowings " \
     "(#{Borrowing.active.count} active, #{Borrowing.returned.count} returned)"
