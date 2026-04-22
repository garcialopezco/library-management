MemberDashboardPolicy = Struct.new(:user, :dashboard) do
  def show? = user.role_member?
end
