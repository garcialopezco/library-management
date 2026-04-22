require "rails_helper"

RSpec.describe Borrowings::Return do
  describe ".call" do
    context "when the borrowing is active" do
      it "stamps returned_at and increments available_copies" do
        # Given
        book = create(:book, total_copies: 1)
        borrowing = Borrowings::Create.call(user: create(:user), book: book)
        expect(book.reload.available_copies).to eq(0)

        # When
        result = described_class.call(borrowing: borrowing)

        # Then
        expect(result).to eq(borrowing)
        expect(result.returned_at).to be_present
        expect(book.reload.available_copies).to eq(1)
      end
    end

    context "when the borrowing is already returned" do
      it "raises AlreadyReturned and does not double-increment available_copies" do
        # Given
        book = create(:book, total_copies: 1)
        borrowing = Borrowings::Create.call(user: create(:user), book: book)
        described_class.call(borrowing: borrowing)
        expect(book.reload.available_copies).to eq(1)

        # When / Then
        expect {
          described_class.call(borrowing: borrowing)
        }.to raise_error(Borrowings::Return::AlreadyReturned)

        expect(book.reload.available_copies).to eq(1)
      end
    end
  end
end
