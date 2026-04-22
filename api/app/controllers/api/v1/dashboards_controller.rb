module Api
  module V1
    class DashboardsController < ApplicationController
      def librarian
        authorize :librarian_dashboard, :show?
        render json: LibrarianDashboardSerializer.new.as_json
      end
    end
  end
end
