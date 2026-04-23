require "rails_helper"

RSpec.describe Book, type: :model do
  describe "validations" do
    it { is_expected.to validate_presence_of(:title) }
    it { is_expected.to validate_presence_of(:author) }
    it { is_expected.to validate_presence_of(:genre) }
    it { is_expected.to validate_presence_of(:isbn) }
    it { is_expected.to validate_presence_of(:total_copies) }

    it {
      is_expected.to validate_numericality_of(:total_copies)
        .only_integer
        .is_greater_than_or_equal_to(1)
    }

    context "isbn uniqueness" do
      subject { build(:book, isbn: "012345678X") }

      it { is_expected.to validate_uniqueness_of(:isbn) }
    end

    describe "available_copies" do
      it "defaults to total_copies on create" do
        # Given / When
        book = create(:book, total_copies: 3)

        # Then
        expect(book.available_copies).to eq(3)
      end

      it "rejects a negative value" do
        # Given
        book = create(:book, total_copies: 2)

        # When
        book.available_copies = -1

        # Then
        expect(book).not_to be_valid
        expect(book.errors[:available_copies]).to be_present
      end

      it "rejects a value greater than total_copies" do
        # Given
        book = create(:book, total_copies: 2)

        # When
        book.available_copies = 3

        # Then
        expect(book).not_to be_valid
        expect(book.errors[:available_copies]).to be_present
      end

      it "raises when total_copies increases" do
        # Given
        book = create(:book, total_copies: 2)

        # When
        book.update!(total_copies: 5)

        # Then
        expect(book.available_copies).to eq(5)
      end

      it "lowers when total_copies decreases" do
        # Given: a book with one borrowed copy (available < total)
        book = create(:book, total_copies: 5)
        book.update_column(:available_copies, 4)

        # When
        book.update!(total_copies: 3)

        # Then
        expect(book.available_copies).to eq(2)
      end

      it "rejects a decrease that would drive available_copies negative" do
        # Given: a book with two borrowed copies (available_copies = 1)
        book = create(:book, total_copies: 3)
        book.update_column(:available_copies, 1)

        # When / Then
        expect { book.update!(total_copies: 1) }.to raise_error(ActiveRecord::RecordInvalid)

        book.reload
        expect(book.total_copies).to eq(3)
        expect(book.available_copies).to eq(1)
      end
    end

    context "isbn format" do
      subject { build(:book) }

      it { is_expected.to allow_value("0123456789").for(:isbn) }
      it { is_expected.to allow_value("012345678X").for(:isbn) }
      it { is_expected.to allow_value("9780306406157").for(:isbn) }

      it { is_expected.not_to allow_value("12345").for(:isbn) }
      it { is_expected.not_to allow_value("12345678901").for(:isbn) }
      it { is_expected.not_to allow_value("12345678901234").for(:isbn) }
      it { is_expected.not_to allow_value("978-0-306-40615-7").for(:isbn) }
      it { is_expected.not_to allow_value("12345678!@").for(:isbn) }
      it { is_expected.not_to allow_value("abcdefghij").for(:isbn) }
      it { is_expected.not_to allow_value("123A456789").for(:isbn) }
      it { is_expected.not_to allow_value("012345678x").for(:isbn) }
    end
  end

  describe ".total_copies_sum" do
    it "sums total_copies across kept books" do
      create(:book, total_copies: 3)
      create(:book, total_copies: 5)

      expect(Book.total_copies_sum).to eq(8)
    end

    it "excludes discarded books" do
      create(:book, total_copies: 4)
      create(:book, total_copies: 2, discarded_at: Time.current)

      expect(Book.total_copies_sum).to eq(4)
    end

    it "returns 0 when there are no kept books" do
      expect(Book.total_copies_sum).to eq(0)
    end
  end

  describe "#discard!" do
    context "with an active borrowing" do
      it "raises RecordInvalid and keeps discarded_at nil" do
        # Given
        book = create(:book)
        create(:borrowing, book: book)

        # When / Then
        expect { book.discard! }.to raise_error(ActiveRecord::RecordInvalid, /active borrowings/)
        expect(book.reload.discarded_at).to be_nil
      end
    end

    context "with only returned borrowings" do
      it "discards the book" do
        # Given
        book = create(:book)
        create(:borrowing, book: book, returned_at: Time.current)

        # When
        book.discard!

        # Then
        expect(book.reload.discarded_at).to be_present
      end
    end
  end
end
