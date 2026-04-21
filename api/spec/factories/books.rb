FactoryBot.define do
  factory :book do
    title  { Faker::Book.title }
    author { Faker::Book.author }
    genre  { Faker::Book.genre }
    sequence(:isbn) { |n| format("978%010d", n) }
    total_copies { 2 }
  end
end
