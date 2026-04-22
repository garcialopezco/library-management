module Api
  module V1
    class UsersController < ApplicationController
      skip_before_action :authenticate, only: :create

      def create
        user = User.create!(user_params)
        session = Session.create!(user: user)

        render json: { token: session.token, user: UserSerializer.new(user).as_json },
               status: :created
      end

      private

      def user_params
        params.require(:user).permit(:email_address, :password, :name)
      end
    end
  end
end
