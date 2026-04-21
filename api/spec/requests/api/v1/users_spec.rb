require "swagger_helper"

RSpec.describe "Api::V1::Users", type: :request do
  path "/api/v1/users" do
    post "Sign up as a member" do
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :payload, in: :body, schema: {
        type: :object,
        properties: {
          user: {
            type: :object,
            properties: {
              email_address: { type: :string, example: "new@example.com" },
              password: { type: :string, example: "password123" }
            },
            required: %w[email_address password]
          }
        },
        required: %w[user]
      }

      response "201", "creates a member and returns a bearer token" do
        let(:payload) do
          { user: { email_address: "new@example.com", password: "password123" } }
        end

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["token"]).to be_a(String)
          expect(body["token"].length).to eq(24)
          expect(body.dig("user", "email_address")).to eq("new@example.com")
          expect(body.dig("user", "role")).to eq("member")
          expect(body.dig("user", "id")).to be_present
          expect(body["user"].keys).not_to include("password", "password_digest")
        end
      end

      response "422", "rejects an invalid payload" do
        let(:payload) do
          { user: { email_address: "new@example.com", password: "short" } }
        end

        run_test! do |response|
          body = JSON.parse(response.body)

          expect(body["errors"]).to be_an(Array)
          expect(body["errors"]).not_to be_empty
        end
      end
    end
  end

  describe "role assignment" do
    it "ignores a client-supplied role and creates a member" do
      post "/api/v1/users",
           params: {
             user: {
               email_address: "sneaky@example.com",
               password: "password123",
               role: "librarian"
             }
           },
           as: :json

      expect(response).to have_http_status(:created)
      expect(JSON.parse(response.body).dig("user", "role")).to eq("member")
    end
  end
end
