RSpec.shared_examples "requires_authentication" do |http_method, path|
  it "returns 401 without an Authorization header" do
    public_send(http_method, path)

    expect(response).to have_http_status(:unauthorized)
  end

  it "returns 401 with a malformed Authorization header" do
    public_send(http_method, path, headers: { "Authorization" => "not-bearer" })

    expect(response).to have_http_status(:unauthorized)
  end

  it "returns 401 with an unknown token" do
    public_send(http_method, path, headers: { "Authorization" => "Bearer unknown-token" })

    expect(response).to have_http_status(:unauthorized)
  end
end
