require "rails_helper"

# SoftDeletable is verified through Book (first adopter).
RSpec.describe "SoftDeletable concern", type: :model do
  describe ".kept" do
    it "returns records without discarded_at" do
      # Given
      kept      = create(:book)
      discarded = create(:book, discarded_at: Time.current)

      # When / Then
      expect(Book.kept).to     include(kept)
      expect(Book.kept).not_to include(discarded)
    end
  end

  describe ".discarded" do
    it "returns only records with discarded_at set" do
      # Given
      kept      = create(:book)
      discarded = create(:book, discarded_at: Time.current)

      # When / Then
      expect(Book.discarded).to     include(discarded)
      expect(Book.discarded).not_to include(kept)
    end
  end

  describe "#discard!" do
    it "sets discarded_at and moves the record to the discarded scope" do
      # Given
      book = create(:book)

      # When
      book.discard!

      # Then
      expect(book.discarded_at).to be_present
      expect(Book.discarded).to include(book)
    end
  end
end
