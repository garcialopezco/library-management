class LibrarianDashboardSerializer
  def as_json(*)
    {
      total_books:    Book.total_copies_sum,
      total_borrowed: Borrowing.active.count,
      due_today: 0,
      members_with_overdue: []
    }
  end
end
