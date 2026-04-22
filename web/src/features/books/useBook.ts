import { useQuery } from "@tanstack/react-query";
import { getBook } from "../../api/books";

export function bookQueryKey(id: number) {
  return ["book", id] as const;
}

export function useBook(id: number) {
  return useQuery({
    queryKey: bookQueryKey(id),
    queryFn: ({ signal }) => getBook(id, signal),
    staleTime: 30_000,
  });
}
