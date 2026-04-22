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

  private

  def set_timestamps
    self.borrowed_at ||= Time.current
    self.due_date    ||= borrowed_at + BORROWING_DURATION_DAYS.days
  end
end
