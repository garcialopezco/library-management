import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBorrowing } from "../../api/borrowings";
import { bookQueryKey } from "../books/useBook";
import { activeBorrowingsQueryKey } from "./useActiveBorrowings";

export function useCreateBorrowing(bookId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => createBorrowing(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookQueryKey(bookId) });
      queryClient.invalidateQueries({ queryKey: activeBorrowingsQueryKey });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });
}
