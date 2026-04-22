class BorrowingSerializer
  def initialize(borrowing)
    @borrowing = borrowing
  end

  def as_json(*)
    {
      id: @borrowing.id,
      user: {
        id:            @borrowing.user.id,
        name:          @borrowing.user.name,
        email_address: @borrowing.user.email_address
      },
      book_id: @borrowing.book_id,
      borrowed_at: @borrowing.borrowed_at,
      due_date: @borrowing.due_date,
      returned_at: @borrowing.returned_at,
      overdue: @borrowing.overdue?,
      status: @borrowing.status,
      book: BookSerializer.new(@borrowing.book).as_json,
      created_at: @borrowing.created_at
    }
  end
end
