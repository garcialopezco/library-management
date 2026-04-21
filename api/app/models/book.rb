class Book < ApplicationRecord
  ISBN_FORMAT = /\A\d{9}[\dX]\z|\A\d{13}\z/

  before_validation :initialize_available_copies, on: :create

  validates :title, :author, :genre, :isbn, :total_copies, presence: true
  validates :isbn, uniqueness: true, format: { with: ISBN_FORMAT }
  validates :total_copies, numericality: { only_integer: true, greater_than_or_equal_to: 1 }

  private

  def initialize_available_copies
    self.available_copies = total_copies
  end
end
