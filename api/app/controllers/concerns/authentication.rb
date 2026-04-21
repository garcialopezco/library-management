module Authentication
  extend ActiveSupport::Concern

  included do
    before_action :authenticate
  end

  private

  def authenticate
    session = find_session_from_bearer_token
    return render_unauthenticated unless session

    Current.user = session.user
    Current.session = session
  end

  def find_session_from_bearer_token
    header = request.headers["Authorization"]
    return nil unless header&.start_with?("Bearer ")

    token = header.sub(/\ABearer\s+/, "").strip.presence
    token && Session.find_by(token: token)
  end

  def render_unauthenticated
    render json: { errors: [ "Authentication required" ] }, status: :unauthorized
  end
end
