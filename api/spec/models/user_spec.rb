require "rails_helper"

RSpec.describe User, type: :model do
  describe "validations" do
    it { is_expected.to validate_presence_of(:email_address) }

    it { is_expected.to allow_value("user@example.com").for(:email_address) }
    it { is_expected.not_to allow_value("not-an-email").for(:email_address) }

    context "email_address uniqueness" do
      subject { build(:user) }

      it { is_expected.to validate_uniqueness_of(:email_address).case_insensitive }
    end

    it { is_expected.to validate_length_of(:password).is_at_least(8) }

    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_length_of(:name).is_at_least(2).is_at_most(100) }

    it "rejects a whitespace-only name" do
      user = build(:user, name: "   ")

      expect(user).not_to be_valid
      expect(user.errors[:name]).to include("can't be blank")
    end

    it "strips leading and trailing whitespace from name" do
      user = create(:user, name: "  Ada Lovelace  ")

      expect(user.name).to eq("Ada Lovelace")
    end
  end

  describe "role" do
    it "defaults to member" do
      expect(User.new.role).to eq("member")
    end

    it "exposes role_member? and role_librarian? predicates" do
      user = build(:user, role: :librarian)

      expect(user.role_librarian?).to be true
      expect(user.role_member?).to be false
    end
  end
end
