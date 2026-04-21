# Seeds the demo users per FR §15: 2 librarians and 12 members.
# Credentials are documented in the README; do not reuse in any non-demo environment.

DEMO_PASSWORD = "password123".freeze

def seed_user(email_address:, role:)
  User.find_or_initialize_by(email_address: email_address).tap do |user|
    user.password = DEMO_PASSWORD
    user.role = role
    user.save!
  end
end

2.times { |i| seed_user(email_address: "librarian#{i + 1}@demo.com", role: :librarian) }
12.times { |i| seed_user(email_address: format("member%02d@demo.com", i + 1), role: :member) }

puts "Seeded #{User.count} users " \
     "(#{User.role_librarian.count} librarians, #{User.role_member.count} members)"
