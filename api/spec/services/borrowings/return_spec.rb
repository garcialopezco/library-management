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

    context "under concurrent return attempts" do
      self.use_transactional_tests = false

      after do
        Borrowing.delete_all
        Session.delete_all
        Book.delete_all
        User.delete_all
      end

      it "lets exactly one caller succeed and raises AlreadyReturned for the other" do
        # Given
        book = create(:book, total_copies: 1)
        borrowing = Borrowings::Create.call(user: create(:user), book: book)
        expect(book.reload.available_copies).to eq(0)

        # When
        results = Concurrent::Array.new
        errors  = Concurrent::Array.new
        threads = 2.times.map do
          Thread.new do
            ActiveRecord::Base.connection_pool.with_connection do
              results << described_class.call(borrowing: Borrowing.find(borrowing.id))
            end
          rescue Borrowings::Return::AlreadyReturned => e
            errors << e
          end
        end
        threads.each(&:join)

        # Then
        expect(results.size).to eq(1)
        expect(errors.size).to eq(1)
        expect(book.reload.available_copies).to eq(1)
      end
    end
  end
end
