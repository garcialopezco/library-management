# Seeds the demo users per FR §15: 2 librarians and 12 members.
# Credentials are documented in the README; do not reuse in any non-demo environment.

DEMO_PASSWORD = "password123".freeze

def seed_user(email_address:, role:, name:)
  User.find_or_initialize_by(email_address: email_address).tap do |user|
    user.password = DEMO_PASSWORD
    user.role = role
    user.name = name
    user.save!
  end
end

DEMO_USERS = [
  { email_address: "librarian1@demo.com", role: :librarian, name: "María García" },
  { email_address: "librarian2@demo.com", role: :librarian, name: "John Smith" },
  { email_address: "member01@demo.com",   role: :member,    name: "Juan Martínez" },
  { email_address: "member02@demo.com",   role: :member,    name: "Mary Johnson" },
  { email_address: "member03@demo.com",   role: :member,    name: "Carlos Rodríguez" },
  { email_address: "member04@demo.com",   role: :member,    name: "Robert Williams" },
  { email_address: "member05@demo.com",   role: :member,    name: "Ana López" },
  { email_address: "member06@demo.com",   role: :member,    name: "Jennifer Brown" },
  { email_address: "member07@demo.com",   role: :member,    name: "Luis Hernández" },
  { email_address: "member08@demo.com",   role: :member,    name: "Michael Davis" },
  { email_address: "member09@demo.com",   role: :member,    name: "Carmen Sánchez" },
  { email_address: "member10@demo.com",   role: :member,    name: "Jessica Miller" },
  { email_address: "member11@demo.com",   role: :member,    name: "Miguel Pérez" },
  { email_address: "member12@demo.com",   role: :member,    name: "Sarah Wilson" }
].freeze

DEMO_USERS.each { |attrs| seed_user(**attrs) }

puts "Seeded #{User.count} users " \
     "(#{User.role_librarian.count} librarians, #{User.role_member.count} members)"
