class User < ApplicationRecord
  has_secure_password

  enum :role, { member: 0, librarian: 1 }, default: :member, prefix: true

  normalizes :email_address, with: ->(e) { e.strip.downcase }

  validates :email_address,
            presence: true,
            format: { with: URI::MailTo::EMAIL_REGEXP },
            uniqueness: { case_sensitive: false }

  validates :password, length: { minimum: 8 }, allow_nil: true
end
