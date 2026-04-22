require "swagger_helper"

RSpec.describe "Api::V1::Sessions", type: :request do
  path "/api/v1/sessions" do
    post "Log in" do
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :payload, in: :body, schema: {
        type: :object,
        properties: {
          email_address: { type: :string, example: "member@example.com" },
          password: { type: :string, example: "password123" }
        },
        required: %w[email_address password]
      }

      response "201", "returns a bearer token and the user" do
        schema "$ref" => "#/components/schemas/AuthSuccess"

        let!(:user) { create(:user, password: "password123") }
        let(:payload) { { email_address: user.email_address, password: "password123" } }

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["token"]).to be_a(String)
          expect(body["token"].length).to eq(24)
          expect(body.dig("user", "id")).to eq(user.id)
          expect(body.dig("user", "email_address")).to eq(user.email_address)
        end
      end

      response "401", "returns a generic error when the password is wrong" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let!(:user) { create(:user, password: "password123") }
        let(:payload) { { email_address: user.email_address, password: "wrong-password" } }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Invalid email or password" ])
        end
      end

      response "401", "returns a generic error for invalid credentials" do
        schema "$ref" => "#/components/schemas/ErrorEnvelope"

        let(:payload) { { email_address: "nobody@example.com", password: "password123" } }

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq("errors" => [ "Invalid email or password" ])
        end
      end
    end
  end

  path "/api/v1/session" do
    delete "Log out" do
      tags "Authentication"
      security [ { bearer_auth: [] } ]
      produces "application/json"

      response "204", "destroys the current session" do
        let(:user) { create(:user) }
        let(:session) { Session.create!(user: user) }
        let(:Authorization) { "Bearer #{session.token}" }

        run_test! do
          expect(Session.exists?(session.id)).to be false
        end
      end
    end

    it_behaves_like "requires_authentication", :delete, "/api/v1/session"
  end

  describe "token revocation flow" do
    it "rejects a token after the session that issued it was destroyed" do
      # Given: user logs in and gets a token
      user = create(:user, password: "password123")
      post "/api/v1/sessions",
           params: { email_address: user.email_address, password: "password123" },
           as: :json
      token = JSON.parse(response.body)["token"]

      # When: user logs out with that token
      delete "/api/v1/session", headers: { "Authorization" => "Bearer #{token}" }
      expect(response).to have_http_status(:no_content)

      # Then: reusing the same token on a protected endpoint returns 401
      delete "/api/v1/session", headers: { "Authorization" => "Bearer #{token}" }
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
