require "rails_helper"

RSpec.describe ReturnPolicy do
  subject { described_class }

  let(:member)    { build(:user, role: :member) }
  let(:librarian) { build(:user, role: :librarian) }
  let(:borrowing) { build(:borrowing) }

  permissions :create? do
    it("denies members")    { expect(subject).not_to permit(member, borrowing) }
    it("grants librarians") { expect(subject).to     permit(librarian, borrowing) }
  end
end
