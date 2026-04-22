import { useQuery } from "@tanstack/react-query";
import { listBorrowings, type BorrowingStatus } from "../../api/borrowings";

export type MyBorrowingsTab = "all" | BorrowingStatus;

export const myBorrowingsQueryKey = (tab: MyBorrowingsTab) =>
  ["borrowings", "mine", tab] as const;

export function useMyBorrowings(tab: MyBorrowingsTab) {
  return useQuery({
    queryKey: myBorrowingsQueryKey(tab),
    queryFn: ({ signal }) =>
      listBorrowings(tab === "all" ? {} : { status: tab }, signal),
    staleTime: 30_000,
  });
}
