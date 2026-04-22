import { useQuery } from "@tanstack/react-query";
import { getMemberDashboard } from "../../api/dashboard";

export const memberDashboardQueryKey = ["dashboard", "member"] as const;

export function useMemberDashboard() {
  return useQuery({
    queryKey: memberDashboardQueryKey,
    queryFn: ({ signal }) => getMemberDashboard(signal),
    staleTime: 30_000,
  });
}
