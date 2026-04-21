require "rails_helper"

RSpec.describe Books::SearchQuery, type: :model do
  describe "#call" do
    let!(:ruby_book) do
      create(:book, title: "Ruby Programming", author: "Ada Lovelace", genre: "Fiction")
    end
    let!(:poetry_book) do
      create(:book, title: "Great Poetry", author: "Jane Austen", genre: "Poetry")
    end
    let!(:discarded_ruby) do
      create(:book, title: "Ruby Gone", discarded_at: Time.current)
    end

    it "filters by partial case-insensitive title" do
      expect(described_class.new.call(title: "ruby")).to contain_exactly(ruby_book)
    end

    it "filters by partial case-insensitive author" do
      expect(described_class.new.call(author: "austen")).to contain_exactly(poetry_book)
    end

    it "filters by case-insensitive exact genre" do
      expect(described_class.new.call(genre: "fiction")).to contain_exactly(ruby_book)
    end

    it "combines filters with AND" do
      expect(described_class.new.call(title: "ruby", author: "lovelace"))
        .to contain_exactly(ruby_book)
    end

    it "excludes discarded books by default" do
      expect(described_class.new.call).not_to include(discarded_ruby)
    end
  end
end
