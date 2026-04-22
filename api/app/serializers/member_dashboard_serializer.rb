class MemberDashboardSerializer
  def initialize(user)
    @user = user
  end

  def as_json(*)
    {
      active_borrowings: @user.borrowings.active.includes(:book).map { |b| BorrowingSerializer.new(b).as_json }
    }
  end
end
