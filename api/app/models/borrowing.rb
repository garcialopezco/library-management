class Borrowing < ApplicationRecord
  BORROWING_DURATION_DAYS = 14

  belongs_to :user
  belongs_to :book

  before_validation :set_timestamps, on: :create

  validates :borrowed_at, :due_date, presence: true

  private

  def set_timestamps
    self.borrowed_at ||= Time.current
    self.due_date    ||= borrowed_at + BORROWING_DURATION_DAYS.days
  end
end
