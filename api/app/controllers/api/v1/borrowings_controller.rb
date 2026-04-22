module Api
  module V1
    class BorrowingsController < ApplicationController
      ALLOWED_STATUS_FILTERS = %w[active returned].freeze

      def index
        if params[:status].present? && !ALLOWED_STATUS_FILTERS.include?(params[:status])
          return render json: { errors: [ "status must be one of: #{ALLOWED_STATUS_FILTERS.join(', ')}" ] },
                        status: :unprocessable_entity
        end

        scope = policy_scope(Borrowing).includes(:book, :user).order(borrowed_at: :desc)
        scope = scope.active   if params[:status] == "active"
        scope = scope.returned if params[:status] == "returned"
        scope = scope.where(book_id: params[:book_id]) if params[:book_id].present?
        @pagy, borrowings = pagy(:offset, scope, limit: per_page_limit)
        render json: {
          data: borrowings.map { |b| BorrowingSerializer.new(b).as_json },
          meta: { page: @pagy.page, per_page: @pagy.limit, total: @pagy.count }
        }
      end

      def show
        borrowing = policy_scope(Borrowing).includes(:book, :user).find(params[:id])
        render json: BorrowingSerializer.new(borrowing).as_json
      end

      def create
        book      = Book.kept.find(params[:book_id])
        borrowing = Borrowing.new(user: Current.user, book: book)
        authorize borrowing

        borrowing = Borrowings::Create.call(user: Current.user, book: book)
        render json: BorrowingSerializer.new(borrowing).as_json, status: :created
      rescue Borrowings::Create::NoCopiesAvailable
        render json: { errors: [ "No copies available" ] }, status: :unprocessable_entity
      rescue Borrowings::Create::AlreadyBorrowed
        render json: { errors: [ "You already have this book borrowed" ] }, status: :unprocessable_entity
      end

      private

      def per_page_limit
        requested = params[:per_page].to_i
        return 20 if requested <= 0
        [ requested, 100 ].min
      end
    end
  end
end
