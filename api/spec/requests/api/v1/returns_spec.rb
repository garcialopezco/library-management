require "swagger_helper"

RSpec.describe "Api::V1::Returns", type: :request do
  path "/api/v1/borrowings/{borrowing_id}/returns" do
    parameter name: :borrowing_id, in: :path, type: :integer

    post "Mark a borrowing as returned" do
      tags "Borrowings"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "200", "marks the borrowing as returned and increments available_copies" do
        schema "$ref" => "#/components/schemas/Borrowing"

        let(:librarian) { create(:user, role: :librarian) }
        let(:session)   { Session.create!(user: librarian) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:member) { create(:user, role: :member) }
        let(:book)   { create(:book, total_copies: 1) }
        let(:borrowing) do
          Borrowings::Create.call(user: member, book: book)
        end
        let(:borrowing_id) { borrowing.id }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to eq(borrowing.id)
          expect(body["status"]).to eq("returned")
          expect(body["returned_at"]).to be_present
          expect(body.dig("user", "id")).to            eq(member.id)
          expect(body.dig("user", "name")).to          eq(member.name)
          expect(body.dig("user", "email_address")).to eq(member.email_address)
          expect(book.reload.available_copies).to eq(1)
        end
      end

      response "403", "returns forbidden when a member attempts to mark the return" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:user)    { create(:user, role: :member) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:borrowing)    { create(:borrowing) }
        let(:borrowing_id) { borrowing.id }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not authorized" ])
        end
      end

      response "422", "returns an error when the borrowing has already been returned" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:librarian) { create(:user, role: :librarian) }
        let(:session)   { Session.create!(user: librarian) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:book) { create(:book, total_copies: 1) }
        let(:borrowing) do
          Borrowings::Create.call(user: create(:user, role: :member), book: book)
        end
        let(:borrowing_id) { borrowing.id }

        before { Borrowings::Return.call(borrowing: borrowing) }

        run_test! do |response|
          body = JSON.parse(response.body)
          expect(body).to eq("errors" => [ "Borrowing has already been returned" ])
          expect(book.reload.available_copies).to eq(1)
        end
      end

      response "404", "returns not found when the borrowing does not exist" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:librarian) { create(:user, role: :librarian) }
        let(:session)   { Session.create!(user: librarian) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:borrowing_id) { 99_999_999 }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not found" ])
        end
      end

      response "401", "returns an error for a missing or invalid bearer token" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:Authorization) { "Bearer unknown-token" }
        let(:borrowing_id)  { 1 }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Authentication required" ])
        end
      end
    end
  end

  it_behaves_like "requires_authentication", :post, "/api/v1/borrowings/1/returns"
end
