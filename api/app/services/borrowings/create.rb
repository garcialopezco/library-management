class Borrowings::Create
  class NoCopiesAvailable < StandardError; end
  class AlreadyBorrowed   < StandardError; end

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
  rescue ActiveRecord::RecordNotUnique
    raise AlreadyBorrowed
  end
end
