class ApplicationController < ActionController::API
  include Authentication
  include Pundit::Authorization

  rescue_from ActiveRecord::RecordInvalid,  with: :render_record_invalid
  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found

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
end
