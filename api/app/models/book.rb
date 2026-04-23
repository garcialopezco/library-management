class Book < ApplicationRecord
  include SoftDeletable

  ISBN_FORMAT = /\A\d{9}[\dX]\z|\A\d{13}\z/

  has_many :borrowings

  before_validation :initialize_available_copies, on: :create
  before_validation :shift_available_copies, on: :update, if: :will_save_change_to_total_copies?

  validates :title, :author, :genre, :isbn, :total_copies, presence: true
  validates :isbn, uniqueness: true, format: { with: ISBN_FORMAT }
  validates :total_copies, numericality: { only_integer: true, greater_than_or_equal_to: 1 }
  validates :available_copies, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validate :available_copies_within_total_copies

  def self.total_copies_sum
    kept.sum(:total_copies)
  end

  def discard!
    if borrowings.active.exists?
      errors.add(:base, "Cannot remove a book with active borrowings")
      raise ActiveRecord::RecordInvalid.new(self)
    end

    super
  end

  private

  def initialize_available_copies
    self.available_copies = total_copies
  end

  def shift_available_copies
    self.available_copies = available_copies + (total_copies - total_copies_was)
  end

  def available_copies_within_total_copies
    return if available_copies.nil? || total_copies.nil?
    return if available_copies <= total_copies

    errors.add(:available_copies, "cannot exceed total_copies")
  end
end
