require "rails_helper"

RSpec.describe Borrowing, type: :model do
  describe "associations" do
    it { is_expected.to belong_to(:user) }
    it { is_expected.to belong_to(:book) }
  end

  describe "validations" do
    it "rejects a persisted borrowing whose borrowed_at is nullified" do
      # Given
      borrowing = create(:borrowing)

      # When
      borrowing.borrowed_at = nil

      # Then
      expect(borrowing).not_to be_valid
      expect(borrowing.errors[:borrowed_at]).to include("can't be blank")
    end

    it "rejects a persisted borrowing whose due_date is nullified" do
      # Given
      borrowing = create(:borrowing)

      # When
      borrowing.due_date = nil

      # Then
      expect(borrowing).not_to be_valid
      expect(borrowing.errors[:due_date]).to include("can't be blank")
    end
  end

  describe "timestamp auto-set on create" do
    it "sets borrowed_at to Time.current when blank" do
      # Given
      user = create(:user)
      book = create(:book)

      # When
      borrowing = Borrowing.create!(user: user, book: book)

      # Then
      expect(borrowing.borrowed_at).to be_within(1.second).of(Time.current)
    end

    it "sets due_date to borrowed_at + 14 days when blank" do
      # Given
      user = create(:user)
      book = create(:book)

      # When
      borrowing = Borrowing.create!(user: user, book: book)

      # Then
      expect(borrowing.due_date).to be_within(1.second).of(borrowing.borrowed_at + 14.days)
    end

    it "respects an explicit borrowed_at" do
      # Given
      user      = create(:user)
      book      = create(:book)
      explicit  = 3.days.ago.change(usec: 0)

      # When
      borrowing = Borrowing.create!(user: user, book: book, borrowed_at: explicit)

      # Then
      expect(borrowing.borrowed_at).to eq(explicit)
      expect(borrowing.due_date).to be_within(1.second).of(explicit + 14.days)
    end
  end
end
