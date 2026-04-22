require "rails_helper"

RSpec.describe MemberDashboardPolicy do
  subject { described_class }

  let(:member)    { build(:user, role: :member) }
  let(:librarian) { build(:user, role: :librarian) }

  permissions :show? do
    it("grants members") { expect(subject).to permit(member, :member_dashboard) }
    it("denies librarians") { expect(subject).not_to permit(librarian, :member_dashboard) }
  end
end
