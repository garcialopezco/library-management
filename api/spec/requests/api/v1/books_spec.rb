require "swagger_helper"

RSpec.describe "Api::V1::Books", type: :request do
  path "/api/v1/books" do
    get "List books" do
      tags "Books"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      parameter name: :title,  in: :query, required: false, schema: { type: :string }
      parameter name: :author, in: :query, required: false, schema: { type: :string }
      parameter name: :genre,  in: :query, required: false, schema: { type: :string }

      response "200", "returns the catalog without discarded books" do
        let(:user)    { create(:user) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let!(:kept)      { create(:book, title: "Kept Book") }
        let!(:discarded) { create(:book, title: "Discarded Book", discarded_at: Time.current) }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body).to be_an(Array)
          ids = body.map { |b| b["id"] }
          expect(ids).to     include(kept.id)
          expect(ids).not_to include(discarded.id)

          entry = body.find { |b| b["id"] == kept.id }
          expect(entry.keys).to include(
            "id", "title", "author", "genre", "isbn",
            "total_copies", "available_copies", "created_at", "updated_at"
          )
          expect(entry.keys).not_to include("discarded_at", "password_digest")
        end
      end
    end
  end

  it_behaves_like "requires_authentication", :get, "/api/v1/books"

  describe "GET /api/v1/books with filters" do
    it "applies title, author, and genre filters" do
      # Given
      user    = create(:user)
      session = Session.create!(user: user)
      match   = create(:book, title: "Ruby Guide", author: "Ada Lovelace", genre: "Fiction")
      create(:book, title: "Poems", author: "Jane Austen", genre: "Poetry")

      # When
      get "/api/v1/books",
          params: { title: "ruby", author: "lovelace", genre: "fiction" },
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      ids = JSON.parse(response.body).map { |b| b["id"] }
      expect(ids).to contain_exactly(match.id)
    end
  end
end
