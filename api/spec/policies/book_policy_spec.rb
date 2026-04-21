require "rails_helper"

RSpec.describe BookPolicy do
  subject { described_class }

  let(:member)    { build(:user, role: :member) }
  let(:librarian) { build(:user, role: :librarian) }
  let(:book)      { build(:book) }

  permissions :index?, :show? do
    it("grants members")    { expect(subject).to permit(member, book) }
    it("grants librarians") { expect(subject).to permit(librarian, book) }
  end

  permissions :create?, :update?, :destroy? do
    it("denies members")    { expect(subject).not_to permit(member, book) }
    it("grants librarians") { expect(subject).to     permit(librarian, book) }
  end

  describe "Scope#resolve" do
    it "returns only kept books" do
      # Given
      kept      = create(:book)
      discarded = create(:book, discarded_at: Time.current)

      # When
      resolved = BookPolicy::Scope.new(member, Book).resolve

      # Then
      expect(resolved).to     include(kept)
      expect(resolved).not_to include(discarded)
    end
  end
end
