require "rails_helper"

RSpec.describe Borrowing, type: :model do
  describe "associations" do
    it { is_expected.to belong_to(:user) }
    it { is_expected.to belong_to(:book) }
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

  describe "#status" do
    it "is 'active' while returned_at is nil" do
      # Given
      borrowing = build(:borrowing, returned_at: nil)

      # When / Then
      expect(borrowing.status).to eq("active")
    end

    it "is 'returned' once returned_at is set" do
      # Given
      borrowing = build(:borrowing, returned_at: Time.current)

      # When / Then
      expect(borrowing.status).to eq("returned")
    end
  end

  describe "#overdue?" do
    it "is true when active and due_date is before today" do
      # Given
      borrowing = build(:borrowing, due_date: 1.day.ago, returned_at: nil)

      # When / Then
      expect(borrowing).to be_overdue
    end

    it "is false when active and due_date is today" do
      # Given
      borrowing = build(:borrowing, due_date: Date.current, returned_at: nil)

      # When / Then
      expect(borrowing).not_to be_overdue
    end

    it "is false when active and due_date is in the future" do
      # Given
      borrowing = build(:borrowing, due_date: 5.days.from_now, returned_at: nil)

      # When / Then
      expect(borrowing).not_to be_overdue
    end

    it "is false when returned, even if due_date is in the past" do
      # Given
      borrowing = build(:borrowing, due_date: 5.days.ago, returned_at: 4.days.ago)

      # When / Then
      expect(borrowing).not_to be_overdue
    end
  end
end
