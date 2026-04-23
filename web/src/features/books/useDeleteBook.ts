import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { deleteBook } from "../../api/books";
import { bookQueryKey } from "./useBook";

export function useDeleteBook(bookId: number) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => deleteBook(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.removeQueries({ queryKey: bookQueryKey(bookId) });
      navigate("/books", { replace: true });
    },
  });
}
