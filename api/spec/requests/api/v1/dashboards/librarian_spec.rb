require "swagger_helper"

RSpec.describe "Api::V1::Dashboards::Librarian", type: :request do
  path "/api/v1/dashboard/librarian" do
    get "Librarian dashboard" do
      tags "Dashboards"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "200", "returns the librarian dashboard envelope" do
        schema "$ref" => "#/components/schemas/LibrarianDashboard"

        let(:librarian)     { create(:user, role: :librarian) }
        let(:session)       { Session.create!(user: librarian) }
        let(:Authorization) { "Bearer #{session.token}" }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body.keys).to contain_exactly(
            "total_books", "total_borrowed", "due_today", "members_with_overdue"
          )
          expect(body["total_books"]).to          be_a(Integer)
          expect(body["total_borrowed"]).to       be_a(Integer)
          expect(body["due_today"]).to            be_a(Integer)
          expect(body["members_with_overdue"]).to be_an(Array)
        end
      end

      response "403", "denies members" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:member)        { create(:user, role: :member) }
        let(:session)       { Session.create!(user: member) }
        let(:Authorization) { "Bearer #{session.token}" }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Not authorized" ])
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
  end

  it_behaves_like "requires_authentication", :get, "/api/v1/dashboard/librarian"
end
