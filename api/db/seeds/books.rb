# Seeds a curated catalog of 30 titles across 6 genres per FR §15.
# ISBNs are validated against Open Library (openlibrary.org), so the frontend
# can construct cover URLs as https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg
# and get real artwork for every row.
#
# Two demo flags on top of the core attributes:
#   all_borrowed: forces available_copies = 0 after creation so FR-BORROW-02 (422
#                 when borrowing a book with no copies) can be demonstrated even
#                 before the Borrowings slice lands.
#   discarded:    soft-deletes the book via SoftDeletable so FR-BOOK-03
#                 (discarded books disappear from the catalog but history
#                 survives) has something to show.
#
# Both flags are temporary scaffolding for this slice. Once the Borrowings model
# exists, "all copies out" becomes real Borrowing rows, and the discarded book
# will carry historical borrowings attached to it.

BOOKS = [
  # Fiction
  { title: "The Lord of the Rings",         author: "J.R.R. Tolkien",         genre: "Fiction", isbn: "9780618640157", total_copies: 3 },
  { title: "A Game of Thrones",             author: "George R.R. Martin",     genre: "Fiction", isbn: "9780553381689", total_copies: 2 },
  { title: "One Hundred Years of Solitude", author: "Gabriel García Márquez", genre: "Fiction", isbn: "9780060883287", total_copies: 2 },
  { title: "Love in the Time of Cholera",   author: "Gabriel García Márquez", genre: "Fiction", isbn: "9780307389732", total_copies: 1 },
  { title: "The House of the Spirits",      author: "Isabel Allende",         genre: "Fiction", isbn: "9781501117015", total_copies: 2 },

  # Non-fiction
  { title: "The Labyrinth of Solitude",             author: "Octavio Paz",       genre: "Non-fiction", isbn: "9780802150424", total_copies: 2 },
  { title: "Sapiens: A Brief History of Humankind", author: "Yuval Noah Harari", genre: "Non-fiction", isbn: "9780062316097", total_copies: 4 },
  { title: "The Pragmatic Programmer",              author: "Andy Hunt",         genre: "Non-fiction", isbn: "9780135957059", total_copies: 2, all_borrowed: true },
  { title: "Thinking, Fast and Slow",               author: "Daniel Kahneman",   genre: "Non-fiction", isbn: "9780374533557", total_copies: 3 },
  { title: "Guns, Germs, and Steel",                author: "Jared M. Diamond",  genre: "Non-fiction", isbn: "9780393317558", total_copies: 1 },

  # Science Fiction
  { title: "Foundation",          author: "Isaac Asimov",   genre: "Science Fiction", isbn: "9780553293357", total_copies: 3 },
  { title: "I, Robot",            author: "Isaac Asimov",   genre: "Science Fiction", isbn: "9780553294385", total_copies: 2 },
  { title: "The Gods Themselves", author: "Isaac Asimov",   genre: "Science Fiction", isbn: "9780553288100", total_copies: 1 },
  { title: "Dune",                author: "Frank Herbert",  genre: "Science Fiction", isbn: "9780441172719", total_copies: 4 },
  { title: "Neuromancer",         author: "William Gibson", genre: "Science Fiction", isbn: "9780441569595", total_copies: 1, discarded: true },

  # Biography
  { title: "Steve Jobs",                      author: "Walter Isaacson",  genre: "Biography", isbn: "9781451648539", total_copies: 2 },
  { title: "Long Walk to Freedom",            author: "Nelson Mandela",   genre: "Biography", isbn: "9780316548182", total_copies: 1 },
  { title: "The Diary of a Young Girl",       author: "Anne Frank",       genre: "Biography", isbn: "9780553577129", total_copies: 2 },
  { title: "Einstein: His Life and Universe", author: "Walter Isaacson",  genre: "Biography", isbn: "9780743264747", total_copies: 2 },
  { title: "I Am Malala",                     author: "Malala Yousafzai", genre: "Biography", isbn: "9780316322409", total_copies: 1 },

  # History
  { title: "A People's History of the United States", author: "Howard Zinn",     genre: "History", isbn: "9780062397348", total_copies: 2 },
  { title: "The Silk Roads",                          author: "Peter Frankopan", genre: "History", isbn: "9781101946329", total_copies: 1 },
  { title: "1491",                                    author: "Charles C. Mann", genre: "History", isbn: "9781400032051", total_copies: 1 },
  { title: "Postwar",                                 author: "Tony Judt",       genre: "History", isbn: "9780143037750", total_copies: 1 },
  { title: "The Guns of August",                      author: "Barbara Tuchman", genre: "History", isbn: "9780345476098", total_copies: 2 },

  # Children's
  { title: "Harry Potter and the Sorcerer's Stone", author: "J.K. Rowling",   genre: "Children's", isbn: "9780439708180", total_copies: 4 },
  { title: "Where the Wild Things Are",             author: "Maurice Sendak", genre: "Children's", isbn: "9780064431781", total_copies: 3 },
  { title: "Charlotte's Web",                       author: "E.B. White",     genre: "Children's", isbn: "9780064400558", total_copies: 3 },
  { title: "The Very Hungry Caterpillar",           author: "Eric Carle",     genre: "Children's", isbn: "9780399226908", total_copies: 2 },
  { title: "Matilda",                               author: "Roald Dahl",     genre: "Children's", isbn: "9780142410370", total_copies: 2 }
].freeze

CORE_ATTRS = %i[title author genre isbn total_copies].freeze

def seed_book(attrs)
  Book.find_or_initialize_by(isbn: attrs[:isbn]).tap do |book|
    book.assign_attributes(attrs.slice(*CORE_ATTRS))
    book.save!

    book.update_column(:available_copies, 0) if attrs[:all_borrowed]
    book.discard! if attrs[:discarded] && book.discarded_at.nil?
  end
end

BOOKS.each { |attrs| seed_book(attrs) }

puts "Seeded #{Book.count} books " \
     "(#{Book.kept.count} kept, #{Book.discarded.count} discarded)"
