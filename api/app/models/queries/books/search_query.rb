class Books::SearchQuery
  def initialize(relation = Book.kept)
    @relation = relation
  end

  def call(title: nil, author: nil, genre: nil)
    scope = @relation
    scope = scope.where("title ILIKE ?",  "%#{title}%")  if title.present?
    scope = scope.where("author ILIKE ?", "%#{author}%") if author.present?
    scope = scope.where("LOWER(genre) = ?", genre.downcase) if genre.present?
    scope
  end
end
