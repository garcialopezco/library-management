require "swagger_helper"

RSpec.describe "Api::V1::Dashboards::Member", type: :request do
  path "/api/v1/dashboard/member" do
    get "Member dashboard" do
      tags "Dashboards"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "200", "returns the caller's active borrowings with an overdue flag" do
        schema "$ref" => "#/components/schemas/MemberDashboard"

        let(:member)        { create(:user, role: :member) }
        let(:session)       { Session.create!(user: member) }
        let(:Authorization) { "Bearer #{session.token}" }

        let(:other_member)   { create(:user, role: :member) }
        let!(:own_active)    { create(:borrowing, user: member, due_date: 3.days.from_now) }
        let!(:own_overdue)   { create(:borrowing, user: member, due_date: 2.days.ago) }
        let!(:own_returned)  { create(:borrowing, user: member, returned_at: Time.current) }
        let!(:other_active)  { create(:borrowing, user: other_member) }

        before { travel_to Date.current.beginning_of_day + 12.hours }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body.keys).to contain_exactly("active_borrowings")

          ids = body["active_borrowings"].map { |b| b["id"] }
          expect(ids).to     include(own_active.id, own_overdue.id)
          expect(ids).not_to include(own_returned.id, other_active.id)

          overdue_entry = body["active_borrowings"].find { |b| b["id"] == own_overdue.id }
          expect(overdue_entry["overdue"]).to be true
          expect(overdue_entry["book"]).to    be_a(Hash)

          active_entry = body["active_borrowings"].find { |b| b["id"] == own_active.id }
          expect(active_entry["overdue"]).to be false

          body["active_borrowings"].each do |b|
            expect(b.dig("user", "id")).to            eq(member.id)
            expect(b.dig("user", "name")).to          eq(member.name)
            expect(b.dig("user", "email_address")).to eq(member.email_address)
          end
        end
      end

      response "403", "denies librarians" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:librarian)     { create(:user, role: :librarian) }
        let(:session)       { Session.create!(user: librarian) }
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

  it_behaves_like "requires_authentication", :get, "/api/v1/dashboard/member"
end
