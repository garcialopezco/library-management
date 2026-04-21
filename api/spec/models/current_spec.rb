require "rails_helper"

RSpec.describe Current do
  it "exposes user and session accessors" do
    user = build(:user)
    session = build(:session, user: user)

    described_class.user = user
    described_class.session = session

    expect(described_class.user).to eq(user)
    expect(described_class.session).to eq(session)
  end
end
