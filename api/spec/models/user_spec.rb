require "rails_helper"

RSpec.describe User, type: :model do
  describe "validations" do
    it { is_expected.to validate_presence_of(:email_address) }

    it { is_expected.to allow_value("user@example.com").for(:email_address) }
    it { is_expected.not_to allow_value("not-an-email").for(:email_address) }
  end
end
