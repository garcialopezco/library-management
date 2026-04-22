import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBorrowing } from "../../api/borrowings";
import { bookQueryKey } from "../books/useBook";

export function useCreateBorrowing(bookId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => createBorrowing(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookQueryKey(bookId) });
      queryClient.invalidateQueries({ queryKey: ["borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });
}
