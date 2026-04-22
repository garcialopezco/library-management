module Api
  module V1
    class DashboardsController < ApplicationController
      def librarian
        authorize :librarian_dashboard, :show?
        render json: LibrarianDashboardSerializer.new.as_json
      end

      def member
        authorize :member_dashboard, :show?
        render json: MemberDashboardSerializer.new(Current.user).as_json
      end
    end
  end
end
