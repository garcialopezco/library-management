class ApplicationController < ActionController::API
  include Authentication
  include Pundit::Authorization
  include Pagy::Method

  rescue_from ActiveRecord::RecordInvalid,  with: :render_record_invalid
  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from Pundit::NotAuthorizedError,   with: :render_not_authorized

  private

  def pundit_user
    Current.user
  end

  def render_record_invalid(exception)
    render json: { errors: exception.record.errors.full_messages },
           status: :unprocessable_entity
  end

  def render_not_found
    render json: { errors: [ "Not found" ] }, status: :not_found
  end

  def render_not_authorized
    render json: { errors: [ "Not authorized" ] }, status: :forbidden
  end
end
