module Api
  module V1
    class BooksController < ApplicationController
      def index
        books = Books::SearchQuery.new(policy_scope(Book)).call(**filter_params)
        render json: books.map { |book| BookSerializer.new(book).as_json }
      end

      def show
        book = policy_scope(Book).find(params[:id])
        render json: BookSerializer.new(book).as_json
      end

      def create
        book = Book.new(book_params)
        authorize book
        book.save!
        render json: BookSerializer.new(book).as_json, status: :created
      end

      def update
        book = policy_scope(Book).find(params[:id])
        authorize book
        book.update!(book_params)
        render json: BookSerializer.new(book).as_json
      end

      def destroy
        book = policy_scope(Book).find(params[:id])
        authorize book
        book.discard!
        head :no_content
      end

      private

      def filter_params
        params.permit(:title, :author, :genre).to_h.symbolize_keys
      end

      def book_params
        params.require(:book).permit(:title, :author, :genre, :isbn, :total_copies)
      end
    end
  end
end
