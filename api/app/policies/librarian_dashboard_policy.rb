LibrarianDashboardPolicy = Struct.new(:user, :dashboard) do
  def show? = user.role_librarian?
end
