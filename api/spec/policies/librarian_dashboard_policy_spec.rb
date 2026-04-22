require "rails_helper"

RSpec.describe LibrarianDashboardPolicy do
  subject { described_class }

  let(:member)    { build(:user, role: :member) }
  let(:librarian) { build(:user, role: :librarian) }

  permissions :show? do
    it("denies members")    { expect(subject).not_to permit(member, :librarian_dashboard) }
    it("grants librarians") { expect(subject).to     permit(librarian, :librarian_dashboard) }
  end
end
