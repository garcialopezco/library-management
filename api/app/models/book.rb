class Book < ApplicationRecord
  ISBN_FORMAT = /\A\d{9}[\dX]\z|\A\d{13}\z/

  validates :title, :author, :genre, :isbn, :total_copies, presence: true
  validates :isbn, uniqueness: true, format: { with: ISBN_FORMAT }
  validates :total_copies, numericality: { only_integer: true, greater_than_or_equal_to: 1 }
end
