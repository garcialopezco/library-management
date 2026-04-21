class User < ApplicationRecord
  has_secure_password

  enum :role, { member: 0, librarian: 1 }, default: :member, prefix: true

  validates :email_address, presence: true
end
