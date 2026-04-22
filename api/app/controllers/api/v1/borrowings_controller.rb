module Api
  module V1
    class BorrowingsController < ApplicationController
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
    end
  end
end
