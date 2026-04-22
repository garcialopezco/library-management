FactoryBot.define do
  factory :borrowing do
    association :user
    association :book
    borrowed_at { Time.current }
    due_date    { borrowed_at + 14.days }
  end
end
