require "swagger_helper"

RSpec.describe "Api::V1::Borrowings", type: :request do
  path "/api/v1/borrowings" do
    get "List borrowings" do
      tags "Borrowings"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      parameter name: :status, in: :query, required: false,
                schema: { type: :string, enum: %w[active returned] }
      parameter name: :book_id, in: :query, required: false,
                schema: { type: :integer }

      response "200", "returns the member's own borrowings in a data+meta envelope, newest first" do
        schema "$ref" => "#/components/schemas/BorrowingList"

        let(:user)         { create(:user, role: :member) }
        let(:other_member) { create(:user, role: :member) }
        let(:session)      { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let!(:older_own)    { create(:borrowing, user: user,         borrowed_at: 3.days.ago) }
        let!(:newer_own)    { create(:borrowing, user: user,         borrowed_at: 1.day.ago) }
        let!(:someone_else) { create(:borrowing, user: other_member, borrowed_at: 2.days.ago) }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body.keys).to contain_exactly("data", "meta")

          ids = body["data"].map { |b| b["id"] }
          expect(ids).to     include(older_own.id, newer_own.id)
          expect(ids).not_to include(someone_else.id)
          expect(ids.first).to eq(newer_own.id)

          entry = body["data"].find { |b| b["id"] == newer_own.id }
          expect(entry.keys).to include(
            "id", "user", "book_id", "borrowed_at", "due_date",
            "returned_at", "overdue", "status", "book", "created_at"
          )

          expect(entry.dig("user", "id")).to            eq(user.id)
          expect(entry.dig("user", "name")).to          eq(user.name)
          expect(entry.dig("user", "email_address")).to eq(user.email_address)

          expect(body["meta"]).to eq("page" => 1, "per_page" => 20, "total" => 2)
        end
      end

      response "200", "returns every borrowing for a librarian" do
        schema "$ref" => "#/components/schemas/BorrowingList"

        let(:librarian) { create(:user, role: :librarian) }
        let(:session)   { Session.create!(user: librarian) }
        let(:Authorization) { "Bearer #{session.token}" }

        let!(:one) { create(:borrowing) }
        let!(:two) { create(:borrowing) }

        run_test! do |response|
          body = JSON.parse(response.body)
          ids  = body["data"].map { |b| b["id"] }

          expect(ids).to include(one.id, two.id)
          expect(body["meta"]["total"]).to eq(2)

          entry = body["data"].find { |b| b["id"] == one.id }
          expect(entry.dig("user", "id")).to            eq(one.user_id)
          expect(entry.dig("user", "name")).to          eq(one.user.name)
          expect(entry.dig("user", "email_address")).to eq(one.user.email_address)
        end
      end

      response "422", "rejects an unknown status filter" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:status) { "bogus" }

        run_test! do |response|
          body = JSON.parse(response.body)
          expect(body["errors"]).to include(a_string_matching(/status/i))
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

    post "Create a borrowing" do
      tags "Borrowings"
      security [ { bearer_auth: [] } ]
      consumes "application/json"
      produces "application/json"

      parameter name: :payload, in: :body, schema: {
        type: :object,
        properties: {
          book_id: { type: :integer, example: 42 }
        },
        required: %w[book_id]
      }

      response "201", "creates the borrowing and returns it with embedded book and derived fields" do
        schema "$ref" => "#/components/schemas/Borrowing"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book)    { create(:book, total_copies: 2) }
        let(:payload) { { book_id: book.id } }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to be_present
          expect(body.dig("user", "id")).to            eq(user.id)
          expect(body.dig("user", "name")).to          eq(user.name)
          expect(body.dig("user", "email_address")).to eq(user.email_address)
          expect(body["book_id"]).to eq(book.id)
          expect(body["status"]).to   eq("active")
          expect(body["overdue"]).to  eq(false)
          expect(body["returned_at"]).to be_nil
          expect(body["book"]["id"]).to    eq(book.id)
          expect(body["book"]["title"]).to eq(book.title)
          expect(book.reload.available_copies).to eq(1)
        end
      end

      response "422", "rejects the request when no copies are available" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) do
          create(:book, total_copies: 1).tap { |b| b.update!(available_copies: 0) }
        end
        let(:payload) { { book_id: book.id } }

        run_test! do |response|
          body = JSON.parse(response.body)
          expect(body["errors"]).to include("No copies available")
        end
      end

      response "422", "rejects the request when the user already has an active borrowing for the book" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book, total_copies: 2) }
        let(:payload) { { book_id: book.id } }

        before { Borrowings::Create.call(user: user, book: book) }

        run_test! do |response|
          body = JSON.parse(response.body)
          expect(body["errors"]).to include("You already have this book borrowed")
        end
      end

      response "404", "returns not found when the book has been soft-deleted" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book)    { create(:book).tap(&:discard!) }
        let(:payload) { { book_id: book.id } }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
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

  describe "POST /api/v1/borrowings with an unknown book_id" do
    it "returns 404 Not found" do
      # Given
      user    = create(:user, role: :member)
      session = Session.create!(user: user)

      # When
      post "/api/v1/borrowings",
           params: { book_id: 99_999_999 },
           headers: { "Authorization" => "Bearer #{session.token}" },
           as: :json

      # Then
      expect(response).to have_http_status(:not_found)
      expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
    end
  end

  it_behaves_like "requires_authentication", :get,  "/api/v1/borrowings"
  it_behaves_like "requires_authentication", :post, "/api/v1/borrowings"
  it_behaves_like "requires_authentication", :get,  "/api/v1/borrowings/1"

  path "/api/v1/borrowings/{id}" do
    parameter name: :id, in: :path, type: :integer

    get "Show a borrowing" do
      tags "Borrowings"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "200", "returns the borrowing when the caller owns it" do
        schema "$ref" => "#/components/schemas/Borrowing"

        let(:user)      { create(:user, role: :member) }
        let(:session)   { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:borrowing) { create(:borrowing, user: user) }
        let(:id)        { borrowing.id }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to eq(borrowing.id)
          expect(body.dig("user", "id")).to            eq(user.id)
          expect(body.dig("user", "name")).to          eq(user.name)
          expect(body.dig("user", "email_address")).to eq(user.email_address)
          expect(body["book"]["id"]).to eq(borrowing.book_id)
          expect(body["status"]).to eq("active")
        end
      end

      response "404", "returns not found when a member asks for someone else's borrowing" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)         { create(:user, role: :member) }
        let(:other_member) { create(:user, role: :member) }
        let(:session)      { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:borrowing) { create(:borrowing, user: other_member) }
        let(:id)        { borrowing.id }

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

  describe "librarian can show any member's borrowing" do
    it "returns 200 and the full borrowing payload" do
      # Given
      member    = create(:user, role: :member)
      librarian = create(:user, role: :librarian)
      session   = Session.create!(user: librarian)
      borrowing = create(:borrowing, user: member)

      # When
      get "/api/v1/borrowings/#{borrowing.id}",
          headers: { "Authorization" => "Bearer #{session.token}" }

      # Then
      body = JSON.parse(response.body)
      expect(response).to have_http_status(:ok)
      expect(body["id"]).to eq(borrowing.id)
      expect(body.dig("user", "id")).to            eq(member.id)
      expect(body.dig("user", "name")).to          eq(member.name)
      expect(body.dig("user", "email_address")).to eq(member.email_address)
    end
  end

  describe "status filter on index" do
    let(:user)    { create(:user, role: :member) }
    let(:session) { Session.create!(user: user) }
    let(:headers) { { "Authorization" => "Bearer #{session.token}" } }

    let!(:active)   { create(:borrowing, user: user, returned_at: nil) }
    let!(:returned) { create(:borrowing, user: user, returned_at: 1.day.ago) }

    it "returns only active borrowings for ?status=active" do
      # When
      get "/api/v1/borrowings", params: { status: "active" }, headers: headers

      # Then
      body = JSON.parse(response.body)
      ids  = body["data"].map { |b| b["id"] }
      expect(ids).to     include(active.id)
      expect(ids).not_to include(returned.id)
      expect(body["meta"]["total"]).to eq(1)
    end

    it "returns only returned borrowings for ?status=returned" do
      # When
      get "/api/v1/borrowings", params: { status: "returned" }, headers: headers

      # Then
      body = JSON.parse(response.body)
      ids  = body["data"].map { |b| b["id"] }
      expect(ids).to     include(returned.id)
      expect(ids).not_to include(active.id)
      expect(body["meta"]["total"]).to eq(1)
    end
  end

  describe "book_id filter on index" do
    let(:librarian) { create(:user, role: :librarian) }
    let(:session)   { Session.create!(user: librarian) }
    let(:headers)   { { "Authorization" => "Bearer #{session.token}" } }

    let(:book_a) { create(:book) }
    let(:book_b) { create(:book) }

    let!(:on_book_a_active)   { create(:borrowing, book: book_a) }
    let!(:on_book_a_returned) { create(:borrowing, book: book_a, returned_at: 1.day.ago) }
    let!(:on_book_b)          { create(:borrowing, book: book_b) }

    it "returns only borrowings for the given book_id" do
      # When
      get "/api/v1/borrowings", params: { book_id: book_a.id }, headers: headers

      # Then
      body = JSON.parse(response.body)
      ids  = body["data"].map { |b| b["id"] }
      expect(ids).to     include(on_book_a_active.id, on_book_a_returned.id)
      expect(ids).not_to include(on_book_b.id)
    end

    it "composes book_id with status=active" do
      # When
      get "/api/v1/borrowings",
          params: { book_id: book_a.id, status: "active" },
          headers: headers

      # Then
      body = JSON.parse(response.body)
      ids  = body["data"].map { |b| b["id"] }
      expect(ids).to     include(on_book_a_active.id)
      expect(ids).not_to include(on_book_a_returned.id, on_book_b.id)
    end

    it "returns an empty data array for an unknown book_id" do
      # When
      get "/api/v1/borrowings", params: { book_id: 99_999_999 }, headers: headers

      # Then
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["data"]).to eq([])
      expect(body["meta"]["total"]).to eq(0)
    end

    it "returns an empty data array for a non-integer book_id" do
      # When
      get "/api/v1/borrowings", params: { book_id: "abc" }, headers: headers

      # Then
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["data"]).to eq([])
      expect(body["meta"]["total"]).to eq(0)
    end

    it "keeps member scoping when filtering by book_id" do
      # Given
      member       = create(:user, role: :member)
      other_member = create(:user, role: :member)
      member_session = Session.create!(user: member)
      member_headers = { "Authorization" => "Bearer #{member_session.token}" }

      own     = create(:borrowing, user: member,       book: book_a)
      others  = create(:borrowing, user: other_member, book: book_a)

      # When
      get "/api/v1/borrowings", params: { book_id: book_a.id }, headers: member_headers

      # Then
      body = JSON.parse(response.body)
      ids  = body["data"].map { |b| b["id"] }
      expect(ids).to     include(own.id)
      expect(ids).not_to include(others.id)
    end
  end

  describe "borrowing history survives book soft-delete" do
    let(:user)      { create(:user, role: :member) }
    let(:session)   { Session.create!(user: user) }
    let(:headers)   { { "Authorization" => "Bearer #{session.token}" } }
    let(:book)      { create(:book, title: "To Be Discarded", author: "Author A") }
    let!(:borrowing) { create(:borrowing, user: user, book: book, returned_at: Time.current) }

    before { book.discard! }

    it "still returns the embedded book on GET /api/v1/borrowings" do
      # When
      get "/api/v1/borrowings", headers: headers

      # Then
      body  = JSON.parse(response.body)
      entry = body["data"].find { |b| b["id"] == borrowing.id }

      expect(entry).to be_present
      expect(entry["book"]["id"]).to     eq(book.id)
      expect(entry["book"]["title"]).to  eq("To Be Discarded")
      expect(entry["book"]["author"]).to eq("Author A")
      expect(entry["status"]).to  eq("returned")
      expect(entry["overdue"]).to eq(false)
    end

    it "still returns the embedded book on GET /api/v1/borrowings/:id" do
      # When
      get "/api/v1/borrowings/#{borrowing.id}", headers: headers

      # Then
      body = JSON.parse(response.body)

      expect(response).to have_http_status(:ok)
      expect(body["id"]).to eq(borrowing.id)
      expect(body["book"]["id"]).to     eq(book.id)
      expect(body["book"]["title"]).to  eq("To Be Discarded")
      expect(body["book"]["author"]).to eq("Author A")
      expect(body["status"]).to  eq("returned")
      expect(body["overdue"]).to eq(false)
    end
  end

  describe "controller ignores client-supplied user_id" do
    it "stores the borrowing under the authenticated user, not the body's user_id" do
      # Given
      caller       = create(:user, role: :member)
      impersonated = create(:user, role: :member)
      session      = Session.create!(user: caller)
      book         = create(:book, total_copies: 1)

      # When
      post "/api/v1/borrowings",
           params: { book_id: book.id, user_id: impersonated.id },
           headers: { "Authorization" => "Bearer #{session.token}" },
           as: :json

      # Then
      body = JSON.parse(response.body)
      expect(response).to have_http_status(:created)
      expect(body.dig("user", "id")).to eq(caller.id)
      expect(Borrowing.find(body["id"]).user_id).to eq(caller.id)
    end
  end
end
