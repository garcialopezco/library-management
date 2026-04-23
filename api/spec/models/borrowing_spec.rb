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
    around { |ex| travel_to(Date.current.beginning_of_day + 12.hours) { ex.run } }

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

  describe ".due_on" do
    it "includes an active borrowing whose due_date falls on the queried day" do
      travel_to Date.current.beginning_of_day + 12.hours do
        borrowing = create(:borrowing, due_date: Time.current)

        expect(Borrowing.due_on(Date.current)).to include(borrowing)
      end
    end

    it "classifies borrowings by the application timezone, not UTC" do
      travel_to(Date.current.end_of_day - 1.hour) do
        borrowing = create(:borrowing, due_date: Time.current)

        expect(Borrowing.due_on(Date.current)).to             include(borrowing)
        expect(Borrowing.due_on(Date.current + 1.day)).not_to include(borrowing)
      end
    end

    it "excludes past and future borrowings" do
      travel_to Date.current.beginning_of_day + 12.hours do
        yesterday = create(:borrowing, due_date: 1.day.ago)
        today     = create(:borrowing, due_date: Time.current)
        tomorrow  = create(:borrowing, due_date: 1.day.from_now)

        result = Borrowing.due_on(Date.current)

        expect(result).to     include(today)
        expect(result).not_to include(yesterday, tomorrow)
      end
    end

    it "excludes returned borrowings" do
      travel_to Date.current.beginning_of_day + 12.hours do
        returned = create(:borrowing, due_date: Time.current, returned_at: Time.current)

        expect(Borrowing.due_on(Date.current)).not_to include(returned)
      end
    end
  end

  describe ".overdue" do
    it "includes active borrowings whose due_date is before today" do
      travel_to Date.current.beginning_of_day + 12.hours do
        overdue = create(:borrowing, due_date: 2.days.ago)
        fresh   = create(:borrowing, due_date: 3.days.from_now)

        expect(Borrowing.overdue).to     include(overdue)
        expect(Borrowing.overdue).not_to include(fresh)
      end
    end

    it "excludes returned borrowings" do
      travel_to Date.current.beginning_of_day + 12.hours do
        returned = create(:borrowing, due_date: 2.days.ago, returned_at: Time.current)

        expect(Borrowing.overdue).not_to include(returned)
      end
    end
  end

  describe ".members_with_overdue_top" do
    it "returns rows with id, name, email_address, and overdue_count" do
      travel_to Date.current.beginning_of_day + 12.hours do
        member = create(:user, role: :member, name: "Ada", email_address: "ada@example.com")
        create(:borrowing, user: member, due_date: 3.days.ago)

        row = Borrowing.members_with_overdue_top(10).first

        expect(row).to eq(id: member.id, name: "Ada", email_address: "ada@example.com", overdue_count: 1)
      end
    end

    it "orders members by oldest overdue due_date first" do
      travel_to Date.current.beginning_of_day + 12.hours do
        older = create(:user, role: :member)
        newer = create(:user, role: :member)
        create(:borrowing, user: older, due_date: 10.days.ago)
        create(:borrowing, user: newer, due_date: 2.days.ago)

        ids = Borrowing.members_with_overdue_top(10).map { |r| r[:id] }

        expect(ids).to eq([ older.id, newer.id ])
      end
    end

    it "counts multiple overdue borrowings per member" do
      travel_to Date.current.beginning_of_day + 12.hours do
        member = create(:user, role: :member)
        create(:borrowing, user: member, due_date: 3.days.ago)
        create(:borrowing, user: member, due_date: 5.days.ago)

        row = Borrowing.members_with_overdue_top(10).find { |r| r[:id] == member.id }

        expect(row[:overdue_count]).to eq(2)
      end
    end

    it "caps the result at the requested size" do
      travel_to Date.current.beginning_of_day + 12.hours do
        12.times do |i|
          member = create(:user, role: :member)
          create(:borrowing, user: member, due_date: (3 + i).days.ago)
        end

        expect(Borrowing.members_with_overdue_top(10).size).to eq(10)
      end
    end
  end
end
