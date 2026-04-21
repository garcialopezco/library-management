require "rails_helper"

RSpec.describe ApplicationPolicy do
  let(:policy) { described_class.new(build(:user), double("record")) }

  %i[index? show? create? new? update? edit? destroy?].each do |action|
    it "denies #{action} by default" do
      expect(policy.public_send(action)).to be false
    end
  end

  describe "Scope#resolve" do
    it "raises because the subclass must define it" do
      scope = described_class::Scope.new(build(:user), double("scope"))

      expect { scope.resolve }.to raise_error(NoMethodError, /must define #resolve/)
    end
  end
end
