class User < ApplicationRecord
  has_secure_password

  enum :role, { member: 0, librarian: 1 }, default: :member, prefix: true

  has_many :borrowings

  normalizes :email_address, with: ->(e) { e.strip.downcase }
  normalizes :name, with: ->(n) { n.to_s.strip }

  validates :email_address,
            presence: true,
            format: { with: URI::MailTo::EMAIL_REGEXP },
            uniqueness: { case_sensitive: false }

  validates :password, length: { minimum: 8 }, allow_nil: true

  validates :name, presence: true, length: { in: 2..100 }
end
