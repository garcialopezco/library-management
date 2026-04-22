class Borrowings::Return
  class AlreadyReturned < StandardError; end

  def self.call(borrowing:)
    new(borrowing: borrowing).call
  end

  def initialize(borrowing:)
    @borrowing = borrowing
  end

  def call
    ActiveRecord::Base.transaction do
      rows = Borrowing.where(id: @borrowing.id, returned_at: nil)
                      .update_all(returned_at: Time.current, updated_at: Time.current)
      raise AlreadyReturned if rows.zero?

      Book.where(id: @borrowing.book_id)
          .update_all("available_copies = available_copies + 1")

      @borrowing.reload
    end
  end
end
