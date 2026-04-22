# Seeds a mixed set of borrowings so the frontend has realistic data:
# overdue by a few days, due today, due tomorrow, due the day after tomorrow,
# plus a couple of returned ones so the ?status=returned filter has matches.
#
# Idempotent: skips any (user, book) pair that already has a borrowing row.
# Dates are computed relative to Time.current on each run, so the demo stays
# fresh day after day without needing to rerun migrations.

BORROWING_SEEDS = [
  # Overdue (due_date in the past; status: active, overdue: true)
  { member: "member01@demo.com", isbn: "9780618640157", due_offset_days: -5 }, # The Lord of the Rings
  { member: "member02@demo.com", isbn: "9780553381689", due_offset_days: -3 }, # A Game of Thrones
  { member: "member03@demo.com", isbn: "9780060883287", due_offset_days: -2 }, # One Hundred Years of Solitude
  { member: "member04@demo.com", isbn: "9781501117015", due_offset_days: -1 }, # The House of the Spirits

  # Due today (status: active, overdue: false -- strict < against Date.current)
  { member: "member05@demo.com", isbn: "9780802150424", due_offset_days: 0 },  # The Labyrinth of Solitude
  { member: "member06@demo.com", isbn: "9780062316097", due_offset_days: 0 },  # Sapiens

  # Due tomorrow
  { member: "member07@demo.com", isbn: "9780374533557", due_offset_days: 1 },  # Thinking, Fast and Slow
  { member: "member08@demo.com", isbn: "9780393317558", due_offset_days: 1 },  # Guns, Germs, and Steel

  # Due the day after tomorrow
  { member: "member09@demo.com", isbn: "9780553293357", due_offset_days: 2 },  # Foundation
  { member: "member10@demo.com", isbn: "9780553294385", due_offset_days: 2 },  # I, Robot

  # Returned (status: returned, overdue: false)
  { member: "member11@demo.com", isbn: "9780441172719", due_offset_days: -6, returned_offset_days: -3 }, # Dune
  { member: "member12@demo.com", isbn: "9780439708180", due_offset_days: -1, returned_offset_days: -1 }, # Harry Potter

  # Extras on member01 so at least one member has multiple active borrowings
  # plus a returned one for history depth.
  { member: "member01@demo.com", isbn: "9780064400558", due_offset_days: 4 },                            # Charlotte's Web
  { member: "member01@demo.com", isbn: "9780142410370", due_offset_days: -16, returned_offset_days: -10 } # Matilda
].freeze

def seed_borrowing(member:, isbn:, due_offset_days:, returned_offset_days: nil)
  user = User.find_by!(email_address: member)
  book = Book.find_by!(isbn: isbn)

  return if Borrowing.exists?(user_id: user.id, book_id: book.id)

  borrowed_at = Time.current - (Borrowing::BORROWING_DURATION_DAYS - due_offset_days).days
  returned_at = returned_offset_days ? Time.current + returned_offset_days.days : nil

  Borrowing.create!(
    user: user,
    book: book,
    borrowed_at: borrowed_at,
    returned_at: returned_at
  )

  if returned_at.nil? && book.available_copies.positive?
    book.update_column(:available_copies, book.available_copies - 1)
  end
end

BORROWING_SEEDS.each { |attrs| seed_borrowing(**attrs) }

puts "Seeded #{Borrowing.count} borrowings " \
     "(#{Borrowing.active.count} active, #{Borrowing.returned.count} returned)"
