class BookPolicy < ApplicationPolicy
  def index?   = true
  def show?    = true
  def create?  = user.role_librarian?
  def update?  = user.role_librarian?
  def destroy? = user.role_librarian?

  class Scope < ApplicationPolicy::Scope
    def resolve
      scope.kept
    end
  end
end
