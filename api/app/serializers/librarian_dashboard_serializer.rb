class LibrarianDashboardSerializer
  MEMBERS_WITH_OVERDUE_CAP = 10

  def as_json(*)
    {
      total_books:          Book.total_copies_sum,
      total_borrowed:       Borrowing.active.count,
      due_today:            Borrowing.due_on(Date.current).count,
      members_with_overdue: Borrowing.members_with_overdue_top(MEMBERS_WITH_OVERDUE_CAP)
    }
  end
end
