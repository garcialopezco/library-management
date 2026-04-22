class BorrowingPolicy < ApplicationPolicy
  def index?  = true
  def show?   = user.role_librarian? || record.user_id == user.id
  def create? = true

  class Scope < ApplicationPolicy::Scope
    def resolve
      return scope.all if user.role_librarian?

      scope.where(user_id: user.id)
    end
  end
end
