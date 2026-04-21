module Api
  module V1
    class SessionsController < ApplicationController
      def create
        user = User.authenticate_by(email_address: params[:email_address], password: params[:password])
        return render json: { errors: [ "Invalid email or password" ] }, status: :unauthorized unless user

        session = Session.create!(user: user)

        render json: { token: session.token, user: UserSerializer.new(user).as_json },
               status: :created
      end
    end
  end
end
