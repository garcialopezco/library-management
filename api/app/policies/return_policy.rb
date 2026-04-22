class ReturnPolicy < ApplicationPolicy
  def create? = user.role_librarian?
end
