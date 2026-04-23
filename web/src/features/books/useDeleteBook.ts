import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { deleteBook } from "../../api/books";
import { ApiError } from "../../api/client";
import { bookQueryKey } from "./useBook";

export function useDeleteBook(bookId: number) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      try {
        await deleteBook(bookId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return;
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.removeQueries({ queryKey: bookQueryKey(bookId) });
      navigate("/books", { replace: true });
    },
  });
}
