require "swagger_helper"

RSpec.describe "Api::V1::Borrowings", type: :request do
  path "/api/v1/borrowings" do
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
          expect(body["user_id"]).to eq(user.id)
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

  it_behaves_like "requires_authentication", :post, "/api/v1/borrowings"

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
      expect(body["user_id"]).to eq(caller.id)
      expect(Borrowing.find(body["id"]).user_id).to eq(caller.id)
    end
  end
end
