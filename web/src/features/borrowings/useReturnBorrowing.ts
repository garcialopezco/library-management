import { useMutation, useQueryClient } from "@tanstack/react-query";
import { returnBorrowing } from "../../api/borrowings";
import { bookQueryKey } from "../books/useBook";
import { bookBorrowingsQueryKey } from "./useBookBorrowings";

export function useReturnBorrowing(bookId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (borrowingId: number) => returnBorrowing(borrowingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookQueryKey(bookId) });
      queryClient.invalidateQueries({
        queryKey: bookBorrowingsQueryKey(bookId),
      });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
