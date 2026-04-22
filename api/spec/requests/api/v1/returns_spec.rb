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

        let(:book) { create(:book, total_copies: 1) }
        let(:borrowing) do
          Borrowings::Create.call(user: create(:user, role: :member), book: book)
        end
        let(:borrowing_id) { borrowing.id }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["id"]).to eq(borrowing.id)
          expect(body["status"]).to eq("returned")
          expect(body["returned_at"]).to be_present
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
    end
  end
end
