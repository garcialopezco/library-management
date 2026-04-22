import { useQuery } from "@tanstack/react-query";
import { getLibrarianDashboard } from "../../api/dashboard";

export const librarianDashboardQueryKey = ["dashboard", "librarian"] as const;

export function useLibrarianDashboard() {
  return useQuery({
    queryKey: librarianDashboardQueryKey,
    queryFn: ({ signal }) => getLibrarianDashboard(signal),
    staleTime: 30_000,
  });
}
