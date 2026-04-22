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

        let!(:book_a)           { create(:book, total_copies: 3) }
        let!(:book_b)           { create(:book, total_copies: 5) }
        let!(:discarded_book)   { create(:book, total_copies: 7, discarded_at: Time.current) }
        let!(:active_a)         { create(:borrowing, book: book_a) }
        let!(:active_b)         { create(:borrowing, book: book_b) }
        let!(:returned)         { create(:borrowing, book: book_a, returned_at: Time.current) }
        let!(:due_today_1)      { create(:borrowing, book: book_a, due_date: Time.current) }
        let!(:due_today_2)      { create(:borrowing, book: book_b, due_date: Time.current) }
        let!(:overdue_member)   { create(:user, role: :member, name: "Ada Lovelace", email_address: "ada@example.com") }
        let!(:overdue_borrow)   { create(:borrowing, user: overdue_member, book: book_a, due_date: 3.days.ago) }

        before { travel_to Date.current.beginning_of_day + 12.hours }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body.keys).to contain_exactly(
            "total_books", "total_borrowed", "due_today", "members_with_overdue"
          )
          expect(body["total_books"]).to    eq(8)
          expect(body["total_borrowed"]).to eq(5)
          expect(body["due_today"]).to      eq(2)
          expect(body["members_with_overdue"]).to eq([
            {
              "id"            => overdue_member.id,
              "name"          => "Ada Lovelace",
              "email_address" => "ada@example.com",
              "overdue_count" => 1
            }
          ])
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
