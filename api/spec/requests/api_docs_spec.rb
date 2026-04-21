require "rails_helper"

RSpec.describe "API documentation", type: :request do
  it "serves the generated OpenAPI YAML" do
    get "/api-docs/v1/swagger.yaml"

    expect(response).to have_http_status(:ok)
  end

  it "serves the Swagger UI index page" do
    get "/api-docs/index.html"

    expect(response).to have_http_status(:ok)
  end
end
