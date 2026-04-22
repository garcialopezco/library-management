module Api
  module V1
    class ReturnsController < ApplicationController
      def create
        borrowing = Borrowing.find(params[:borrowing_id])
        authorize borrowing, :create?, policy_class: ReturnPolicy

        borrowing = Borrowings::Return.call(borrowing: borrowing)
        render json: BorrowingSerializer.new(borrowing).as_json
      end
    end
  end
end
