require "rails_helper"

RSpec.describe BorrowingPolicy do
  subject { described_class }

  let(:member)       { create(:user, role: :member) }
  let(:other_member) { create(:user, role: :member) }
  let(:librarian)    { create(:user, role: :librarian) }
  let(:book)         { create(:book) }
  let(:borrowing)    { create(:borrowing, user: member, book: book) }

  permissions :index?, :create? do
    it("grants members")    { expect(subject).to permit(member, Borrowing) }
    it("grants librarians") { expect(subject).to permit(librarian, Borrowing) }
  end

  permissions :show? do
    it("grants the owner")        { expect(subject).to     permit(member, borrowing) }
    it("grants any librarian")    { expect(subject).to     permit(librarian, borrowing) }
    it("denies any other member") { expect(subject).not_to permit(other_member, borrowing) }
  end

  describe "Scope#resolve" do
    it "returns only the member's own borrowings for a member" do
      # Given
      mine     = create(:borrowing, user: member)
      someones = create(:borrowing, user: other_member)

      # When
      resolved = BorrowingPolicy::Scope.new(member, Borrowing).resolve

      # Then
      expect(resolved).to     include(mine)
      expect(resolved).not_to include(someones)
    end

    it "returns all borrowings for a librarian" do
      # Given
      one = create(:borrowing, user: member)
      two = create(:borrowing, user: other_member)

      # When
      resolved = BorrowingPolicy::Scope.new(librarian, Borrowing).resolve

      # Then
      expect(resolved).to include(one, two)
    end
  end
end
