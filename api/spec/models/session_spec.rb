require "rails_helper"

RSpec.describe Session, type: :model do
  describe "associations" do
    it { is_expected.to belong_to(:user) }
  end

  describe "token" do
    it "generates a unique token on create" do
      one = create(:session)
      other = create(:session)

      expect(one.token).not_to eq(other.token)
      expect(one.token.length).to eq(24)
    end

    it "requires a token at the database level" do
      session = create(:session)

      expect { session.update_columns(token: nil) }
        .to raise_error(ActiveRecord::NotNullViolation)
    end
  end
end
