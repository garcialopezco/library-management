require "rails_helper"

RSpec.describe Book, type: :model do
  describe "validations" do
    it { is_expected.to validate_presence_of(:title) }
    it { is_expected.to validate_presence_of(:author) }
    it { is_expected.to validate_presence_of(:genre) }
    it { is_expected.to validate_presence_of(:isbn) }
    it { is_expected.to validate_presence_of(:total_copies) }

    context "isbn uniqueness" do
      subject { build(:book, isbn: "012345678X") }

      it { is_expected.to validate_uniqueness_of(:isbn) }
    end
  end
end
