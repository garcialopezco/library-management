# frozen_string_literal: true

require 'rails_helper'

RSpec.configure do |config|
  # Specify a root folder where Swagger JSON files are generated
  # NOTE: If you're using the rswag-api to serve API descriptions, you'll need
  # to ensure that it's configured to serve Swagger from the same folder
  config.openapi_root = Rails.root.join('swagger').to_s

  # Define one or more Swagger documents and provide global metadata for each one
  # When you run the 'rswag:specs:swaggerize' rake task, the complete Swagger will
  # be generated at the provided relative path under openapi_root
  # By default, the operations defined in spec files are added to the first
  # document below. You can override this behavior by adding a openapi_spec tag to the
  # the root example_group in your specs, e.g. describe '...', openapi_spec: 'v2/swagger.json'
  config.openapi_specs = {
    "v1/swagger.yaml" => {
      openapi: "3.0.1",
      info: {
        title: "Library Management API",
        version: "v1",
        description: "REST API for the Library Management System. See docs/FUNCTIONAL_REQUIREMENTS.md."
      },
      paths: {},
      servers: [
        { url: "http://localhost:3000", description: "Local development" }
      ],
      components: {
        securitySchemes: {
          bearer_auth: {
            type: :http,
            scheme: :bearer,
            bearerFormat: "opaque"
          }
        },
        schemas: {
          User: {
            type: :object,
            properties: {
              id: { type: :integer, example: 1 },
              email_address: { type: :string, format: :email, example: "member@example.com" },
              role: { type: :string, enum: %w[member librarian], example: "member" },
              name: { type: :string, example: "Ada Lovelace" },
              created_at: { type: :string, format: "date-time", example: "2026-04-21T12:00:00Z" }
            },
            required: %w[id email_address role name created_at]
          },
          AuthSuccess: {
            type: :object,
            properties: {
              token: { type: :string, example: "abc123def456ghi789jkl012" },
              user: { "$ref" => "#/components/schemas/User" }
            },
            required: %w[token user]
          },
          ErrorEnvelope: {
            type: :object,
            properties: {
              errors: {
                type: :array,
                items: { type: :string },
                example: [ "Invalid email or password" ]
              }
            },
            required: %w[errors]
          },
          Book: {
            type: :object,
            properties: {
              id:               { type: :integer, example: 42 },
              title:            { type: :string,  example: "The Pragmatic Programmer" },
              author:           { type: :string,  example: "Andy Hunt" },
              genre:            { type: :string,  example: "Non-fiction" },
              isbn:             { type: :string,  example: "9780135957059" },
              total_copies:     { type: :integer, example: 3 },
              available_copies: { type: :integer, example: 2 },
              created_at:       { type: :string,  format: "date-time", example: "2026-04-21T12:00:00Z" },
              updated_at:       { type: :string,  format: "date-time", example: "2026-04-21T12:30:00Z" }
            },
            required: %w[id title author genre isbn total_copies available_copies created_at updated_at]
          },
          PaginationMeta: {
            type: :object,
            properties: {
              page:     { type: :integer, example: 1 },
              per_page: { type: :integer, example: 20 },
              total:    { type: :integer, example: 37 }
            },
            required: %w[page per_page total]
          },
          BookList: {
            type: :object,
            properties: {
              data: {
                type: :array,
                items: { "$ref" => "#/components/schemas/Book" }
              },
              meta: { "$ref" => "#/components/schemas/PaginationMeta" }
            },
            required: %w[data meta]
          },
          Borrowing: {
            type: :object,
            properties: {
              id:          { type: :integer, example: 17 },
              user: {
                type: :object,
                properties: {
                  id:            { type: :integer, example: 42 },
                  name:          { type: :string,  example: "Ada Lovelace" },
                  email_address: { type: :string,  format: :email, example: "member@example.com" }
                },
                required: %w[id name email_address]
              },
              book_id:     { type: :integer, example: 9 },
              borrowed_at: { type: :string,  format: "date-time", example: "2026-04-22T12:00:00Z" },
              due_date:    { type: :string,  format: "date-time", example: "2026-05-06T12:00:00Z" },
              returned_at: { type: :string,  format: "date-time", nullable: true, example: nil },
              overdue:     { type: :boolean, example: false },
              status:      { type: :string,  enum: %w[active returned], example: "active" },
              book:        { "$ref" => "#/components/schemas/Book" },
              created_at:  { type: :string,  format: "date-time", example: "2026-04-22T12:00:00Z" }
            },
            required: %w[id user book_id borrowed_at due_date overdue status book created_at]
          },
          BorrowingList: {
            type: :object,
            properties: {
              data: {
                type: :array,
                items: { "$ref" => "#/components/schemas/Borrowing" }
              },
              meta: { "$ref" => "#/components/schemas/PaginationMeta" }
            },
            required: %w[data meta]
          },
          LibrarianDashboard: {
            type: :object,
            properties: {
              total_books:    { type: :integer, example: 120 },
              total_borrowed: { type: :integer, example: 18 },
              due_today:      { type: :integer, example: 4 },
              members_with_overdue: {
                type: :array,
                items: {
                  type: :object,
                  properties: {
                    id:            { type: :integer, example: 7 },
                    name:          { type: :string,  example: "Amelie Dubois" },
                    email_address: { type: :string,  format: :email, example: "member03@demo.com" },
                    overdue_count: { type: :integer, example: 2 }
                  },
                  required: %w[id name email_address overdue_count]
                },
                example: []
              }
            },
            required: %w[total_books total_borrowed due_today members_with_overdue]
          },
          MemberDashboard: {
            type: :object,
            properties: {
              active_borrowings: {
                type: :array,
                items: { "$ref" => "#/components/schemas/Borrowing" }
              }
            },
            required: %w[active_borrowings]
          }
        }
      }
    }
  }

  # Specify the format of the output Swagger file when running 'rswag:specs:swaggerize'.
  # The openapi_specs configuration option has the filename including format in
  # the key, this may want to be changed to avoid putting yaml in json files.
  # Defaults to json. Accepts ':json' and ':yaml'.
  config.openapi_format = :yaml
end
