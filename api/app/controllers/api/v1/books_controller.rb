module Api
  module V1
    class BooksController < ApplicationController
      def index
        books = policy_scope(Book)
        render json: books.map { |book| BookSerializer.new(book).as_json }
      end
    end
  end
end
