require "rails_helper"

RSpec.describe Borrowings::Create do
  describe ".call" do
    context "when the book has available copies" do
      it "creates the borrowing and decrements available_copies" do
        # Given
        user = create(:user)
        book = create(:book, total_copies: 1)

        # When
        borrowing = described_class.call(user: user, book: book)

        # Then
        expect(borrowing).to be_persisted
        expect(borrowing.user).to eq(user)
        expect(borrowing.book).to eq(book)
        expect(book.reload.available_copies).to eq(0)
      end
    end

    context "when the book has no available copies" do
      it "raises NoCopiesAvailable and leaves inventory untouched" do
        # Given
        user = create(:user)
        book = create(:book, total_copies: 1)
        book.update!(available_copies: 0)

        # When / Then
        expect {
          described_class.call(user: user, book: book)
        }.to raise_error(Borrowings::Create::NoCopiesAvailable)

        expect(book.reload.available_copies).to eq(0)
        expect(Borrowing.count).to eq(0)
      end
    end

    context "when the user already has an active borrowing for the book" do
      it "raises AlreadyBorrowed and rolls back the decrement" do
        # Given
        user = create(:user)
        book = create(:book, total_copies: 2)
        described_class.call(user: user, book: book)
        expect(book.reload.available_copies).to eq(1)

        # When / Then
        expect {
          described_class.call(user: user, book: book)
        }.to raise_error(Borrowings::Create::AlreadyBorrowed)

        expect(book.reload.available_copies).to eq(1)
        expect(Borrowing.count).to eq(1)
      end
    end
  end
end
