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

      response "200", "returns the catalog in a data+meta envelope, excluding discarded books" do
        schema "$ref" => "#/components/schemas/BookList"

        let(:user)    { create(:user) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let!(:kept)      { create(:book, title: "Kept Book") }
        let!(:discarded) { create(:book, title: "Discarded Book", discarded_at: Time.current) }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body.keys).to contain_exactly("data", "meta")
          expect(body["data"]).to be_an(Array)

          ids = body["data"].map { |b| b["id"] }
          expect(ids).to     include(kept.id)
          expect(ids).not_to include(discarded.id)

          entry = body["data"].find { |b| b["id"] == kept.id }
          expect(entry.keys).to include(
            "id", "title", "author", "genre", "isbn",
            "total_copies", "available_copies", "created_at", "updated_at"
          )
          expect(entry.keys).not_to include("discarded_at", "password_digest")

          expect(body["meta"].keys).to contain_exactly("page", "per_page", "total")
          expect(body["meta"]["page"]).to     eq(1)
          expect(body["meta"]["per_page"]).to eq(20)
          expect(body["meta"]["total"]).to    eq(1)
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end

    post "Create a book" do
      tags "Books"
      security [ { bearer_auth: [] } ]
      consumes "application/json"
      produces "application/json"

      parameter name: :payload, in: :body, schema: {
        type: :object,
        properties: {
          title:        { type: :string,  example: "The Pragmatic Programmer" },
          author:       { type: :string,  example: "Andy Hunt" },
          genre:        { type: :string,  example: "Non-fiction" },
          isbn:         { type: :string,  example: "9780135957059" },
          total_copies: { type: :integer, example: 3 }
        },
        required: %w[title author genre isbn total_copies]
      }

      response "201", "creates the book and returns it" do
        schema "$ref" => "#/components/schemas/Book"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:payload) do
          {
            title: "The Pragmatic Programmer",
            author: "Andy Hunt",
            genre: "Non-fiction",
            isbn: "9780135957059",
            total_copies: 3
          }
        end

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to be_present
          expect(body["title"]).to eq("The Pragmatic Programmer")
          expect(body["available_copies"]).to eq(3)
          expect(body.keys).not_to include("discarded_at")
        end
      end

      response "403", "forbids members from creating books" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:payload) do
          {
            title: "X", author: "Y", genre: "Fiction",
            isbn: "9780000000001", total_copies: 1
          }
        end

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not authorized" ])
        end
      end

      response "422", "rejects an invalid payload" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:payload) { { title: "", author: "", genre: "", isbn: "bad", total_copies: 0 } }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["errors"]).to be_an(Array)
          expect(body["errors"]).not_to be_empty
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }
        let(:payload)       { {} }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end
  end

  it_behaves_like "requires_authentication", :get,    "/api/v1/books"
  it_behaves_like "requires_authentication", :post,   "/api/v1/books"
  it_behaves_like "requires_authentication", :patch,  "/api/v1/books/1"
  it_behaves_like "requires_authentication", :delete, "/api/v1/books/1"

  path "/api/v1/books/{id}" do
    parameter name: :id, in: :path, type: :integer

    get "Show a book" do
      tags "Books"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "200", "returns the book" do
        schema "$ref" => "#/components/schemas/Book"

        let(:user)    { create(:user) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book) }
        let(:id)   { book.id }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to eq(book.id)
          expect(body["title"]).to eq(book.title)
        end
      end

      response "404", "returns not found for an unknown id" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:id) { 0 }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }
        let(:id)            { 1 }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end

    patch "Update a book" do
      tags "Books"
      security [ { bearer_auth: [] } ]
      consumes "application/json"
      produces "application/json"

      parameter name: :payload, in: :body, schema: {
        type: :object,
        properties: {
          title:        { type: :string },
          author:       { type: :string },
          genre:        { type: :string },
          isbn:         { type: :string },
          total_copies: { type: :integer }
        }
      }

      response "200", "updates the book" do
        schema "$ref" => "#/components/schemas/Book"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book)    { create(:book, title: "Old Title") }
        let(:id)      { book.id }
        let(:payload) { { title: "New Title" } }

        run_test! do |response|
          expect(JSON.parse(response.body)["title"]).to eq("New Title")
        end
      end

      response "403", "forbids members from updating" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book)    { create(:book) }
        let(:id)      { book.id }
        let(:payload) { { title: "Hijacked" } }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not authorized" ])
        end
      end

      response "404", "returns not found for a discarded book" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book)    { create(:book, discarded_at: Time.current) }
        let(:id)      { book.id }
        let(:payload) { { title: "Doesn't matter" } }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }
        let(:id)            { 1 }
        let(:payload)       { {} }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end

    delete "Remove a book" do
      tags "Books"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "204", "soft-deletes the book" do
        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book) }
        let(:id)   { book.id }

        run_test! do
          expect(book.reload.discarded_at).to be_present
        end
      end

      response "403", "forbids members from removing books" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book) }
        let(:id)   { book.id }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not authorized" ])
          expect(book.reload.discarded_at).to be_nil
        end
      end

      response "422", "rejects removal when active borrowings exist" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book) }
        let(:id)   { book.id }

        before { create(:borrowing, book: book) }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq(
            "errors" => [ "Cannot remove a book with active borrowings" ]
          )
          expect(book.reload.discarded_at).to be_nil
        end
      end

      response "404", "returns not found for a discarded book" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :librarian) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book, discarded_at: Time.current) }
        let(:id)   { book.id }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }
        let(:id)            { 1 }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end
  end

  describe "after DELETE /api/v1/books/:id" do
    it "hides the book from index and show" do
      # Given
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)
      headers   = { "Authorization" => "Bearer #{session.token}" }
      book      = create(:book)

      # When
      delete "/api/v1/books/#{book.id}", headers: headers

      # Then
      expect(response).to have_http_status(:no_content)

      get "/api/v1/books", headers: headers
      ids = JSON.parse(response.body)["data"].map { |b| b["id"] }
      expect(ids).not_to include(book.id)

      get "/api/v1/books/#{book.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /api/v1/books/:id for a discarded book" do
    it "returns 404" do
      # Given
      user     = create(:user)
      session  = Session.create!(user: user)
      book     = create(:book, discarded_at: Time.current)

      # When
      get "/api/v1/books/#{book.id}",
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /api/v1/books with pagination params" do
    it "returns the requested page size on the requested page" do
      # Given
      user    = create(:user)
      session = Session.create!(user: user)
      create_list(:book, 25)

      # When
      get "/api/v1/books",
          params: { page: 2, per_page: 10 },
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      body = JSON.parse(response.body)
      expect(body["data"].length).to      eq(10)
      expect(body["meta"]["page"]).to     eq(2)
      expect(body["meta"]["per_page"]).to eq(10)
      expect(body["meta"]["total"]).to    eq(25)
    end

    it "caps per_page at 100 when the client requests more" do
      # Given
      user    = create(:user)
      session = Session.create!(user: user)
      create_list(:book, 105)

      # When
      get "/api/v1/books",
          params: { per_page: 500 },
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      body = JSON.parse(response.body)
      expect(body["meta"]["per_page"]).to eq(100)
      expect(body["data"].length).to      eq(100)
    end

    it "composes filters with pagination, reporting the filtered total" do
      # Given
      user    = create(:user)
      session = Session.create!(user: user)
      create_list(:book, 15, genre: "Fiction")
      create_list(:book, 10, genre: "Non-fiction")

      # When
      get "/api/v1/books",
          params: { genre: "fiction", per_page: 5 },
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      body = JSON.parse(response.body)
      expect(body["data"].length).to   eq(5)
      expect(body["meta"]["total"]).to eq(15)
    end
  end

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
      ids = JSON.parse(response.body)["data"].map { |b| b["id"] }
      expect(ids).to contain_exactly(match.id)
    end
  end

  describe "POST /api/v1/books strong params" do
    it "ignores available_copies sent in the payload" do
      # Given
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)

      # When: payload tries to set available_copies directly
      post "/api/v1/books",
           params: {
             title: "X", author: "Y", genre: "Fiction",
             isbn: "9781234567890", total_copies: 3, available_copies: 99
           },
           headers: { "Authorization" => "Bearer #{session.token}" },
           as: :json

      # Then: the server-side derivation wins
      expect(response).to have_http_status(:created)
      body = JSON.parse(response.body)
      expect(body["total_copies"]).to     eq(3)
      expect(body["available_copies"]).to eq(3)
    end
  end

  describe "PATCH /api/v1/books/:id updating total_copies" do
    it "shifts available_copies by the same delta" do
      # Given
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)
      book      = create(:book, total_copies: 2) # available_copies = 2 from create callback

      # When
      patch "/api/v1/books/#{book.id}",
            params: { total_copies: 5 },
            headers: { "Authorization" => "Bearer #{session.token}" },
            as: :json

      # Then
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["total_copies"]).to     eq(5)
      expect(body["available_copies"]).to eq(5)
    end
  end

  describe "controller reads payloads from the request root, not from :book" do
    it "POST ignores fields nested under :book and returns 422" do
      # Given
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)

      # When: legacy wrapped body
      post "/api/v1/books",
           params: { book: {
             title: "Wrapped", author: "X", genre: "Fiction",
             isbn: "9780000000002", total_copies: 1
           } },
           headers: { "Authorization" => "Bearer #{session.token}" },
           as: :json

      # Then: nothing at the root to permit, validation fails
      expect(response).to have_http_status(422)
      expect(JSON.parse(response.body)["errors"]).to be_an(Array).and be_any
    end

    it "PATCH ignores fields nested under :book and leaves the book unchanged" do
      # Given
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)
      book      = create(:book, title: "Original")

      # When: legacy wrapped body
      patch "/api/v1/books/#{book.id}",
            params: { book: { title: "Changed via wrapper" } },
            headers: { "Authorization" => "Bearer #{session.token}" },
            as: :json

      # Then: nothing at the root to permit, the book stays unchanged
      expect(response).to have_http_status(:ok)
      expect(book.reload.title).to eq("Original")
    end
  end
end
