import { useQuery } from "@tanstack/react-query";
import { listBorrowings } from "../../api/borrowings";

export const activeBorrowingsQueryKey = ["borrowings", "active"] as const;

export function useActiveBorrowings(options: { enabled: boolean }) {
  return useQuery({
    queryKey: activeBorrowingsQueryKey,
    queryFn: ({ signal }) => listBorrowings({ status: "active" }, signal),
    enabled: options.enabled,
    staleTime: 30_000,
  });
}
