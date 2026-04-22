import { useQuery } from "@tanstack/react-query";
import { listBooks, type ListBooksParams } from "../../api/books";

export function booksQueryKey(params: ListBooksParams) {
  return [
    "books",
    {
      query: params.query?.trim() ?? "",
      field: params.field ?? "title",
      genre: params.genre ?? "",
    },
  ] as const;
}

export function useBooks(params: ListBooksParams) {
  return useQuery({
    queryKey: booksQueryKey(params),
    queryFn: ({ signal }) => listBooks(params, signal),
    staleTime: 30_000,
  });
}
