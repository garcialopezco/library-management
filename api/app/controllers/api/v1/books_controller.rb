module Api
  module V1
    class BooksController < ApplicationController
      def index
        books = Books::SearchQuery.new(policy_scope(Book)).call(**filter_params)
        render json: books.map { |book| BookSerializer.new(book).as_json }
      end

      private

      def filter_params
        params.permit(:title, :author, :genre).to_h.symbolize_keys
      end
    end
  end
end
