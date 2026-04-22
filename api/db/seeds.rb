# Orchestrates per-resource seed files under db/seeds/.
# Order matters: each file may reference records created by earlier ones.
# All seed files must be idempotent (safe to re-run).

%w[
  users
  books
  borrowings
].each do |resource|
  load Rails.root.join("db/seeds/#{resource}.rb")
end
