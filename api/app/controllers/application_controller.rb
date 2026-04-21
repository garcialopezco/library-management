class ApplicationController < ActionController::API
  include Authentication
  include Pundit::Authorization

  rescue_from ActiveRecord::RecordInvalid, with: :render_record_invalid

  private

  def pundit_user
    Current.user
  end

  def render_record_invalid(exception)
    render json: { errors: exception.record.errors.full_messages },
           status: :unprocessable_entity
  end
end
