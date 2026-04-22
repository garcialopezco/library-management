class Borrowing < ApplicationRecord
  BORROWING_DURATION_DAYS = 14

  belongs_to :user
  belongs_to :book

  scope :active,   -> { where(returned_at: nil) }
  scope :returned, -> { where.not(returned_at: nil) }

  before_validation :set_timestamps, on: :create

  def status
    returned_at.nil? ? "active" : "returned"
  end

  def overdue?
    returned_at.nil? && due_date < Date.current
  end

  def self.due_on(date)
    zoned_day = date.in_time_zone
    active.where(due_date: zoned_day.beginning_of_day..zoned_day.end_of_day)
  end

  def self.overdue
    active.where(due_date: ...Date.current.in_time_zone.beginning_of_day)
  end

  def self.members_with_overdue_top(limit)
    overdue
      .joins(:user)
      .group("users.id", "users.name", "users.email_address")
      .order(Arel.sql("MIN(borrowings.due_date) ASC"))
      .limit(limit)
      .pluck("users.id", "users.name", "users.email_address", Arel.sql("COUNT(borrowings.id)"))
      .map { |id, name, email, count| { id: id, name: name, email_address: email, overdue_count: count } }
  end

  private

  def set_timestamps
    self.borrowed_at ||= Time.current
    self.due_date    ||= borrowed_at + BORROWING_DURATION_DAYS.days
  end
end
