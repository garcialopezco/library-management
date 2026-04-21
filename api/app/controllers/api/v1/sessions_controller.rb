module Api
  module V1
    class SessionsController < ApplicationController
      skip_before_action :authenticate, only: :create

      def create
        user = User.authenticate_by(email_address: params[:email_address], password: params[:password])
        return render json: { errors: [ "Invalid email or password" ] }, status: :unauthorized unless user

        session = Session.create!(user: user)

        render json: { token: session.token, user: UserSerializer.new(user).as_json },
               status: :created
      end

      def destroy
        Current.session.destroy!
        head :no_content
      end
    end
  end
end
