import { useQuery } from "@tanstack/react-query";
import { listBorrowings } from "../../api/borrowings";

export function bookBorrowingsQueryKey(bookId: number) {
  return ["borrowings", "book", bookId, "active"] as const;
}

export function useBookBorrowings(
  bookId: number,
  options: { enabled: boolean },
) {
  return useQuery({
    queryKey: bookBorrowingsQueryKey(bookId),
    queryFn: ({ signal }) =>
      listBorrowings({ status: "active", book_id: bookId }, signal),
    enabled: options.enabled,
    staleTime: 30_000,
  });
}
