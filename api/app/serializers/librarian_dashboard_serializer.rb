class LibrarianDashboardSerializer
  def as_json(*)
    {
      total_books: 0,
      total_borrowed: 0,
      due_today: 0,
      members_with_overdue: []
    }
  end
end
