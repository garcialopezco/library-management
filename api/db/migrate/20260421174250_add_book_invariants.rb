class AddBookInvariants < ActiveRecord::Migration[8.1]
  def change
    add_check_constraint :books, "total_copies >= 1",
                         name: "books_total_copies_positive"
    add_check_constraint :books, "available_copies >= 0",
                         name: "books_available_copies_non_negative"
    add_check_constraint :books, "available_copies <= total_copies",
                         name: "books_available_copies_within_total"
  end
end
