import { z } from "zod";
import { borrowingSchema } from "./borrowings";
import { apiFetch } from "./client";

const memberDashboardSchema = z.object({
  active_borrowings: z.array(borrowingSchema),
});

export type MemberDashboard = z.infer<typeof memberDashboardSchema>;

export async function getMemberDashboard(
  signal?: AbortSignal,
): Promise<MemberDashboard> {
  const data = await apiFetch<unknown>("/api/v1/dashboard/member", { signal });
  return memberDashboardSchema.parse(data);
}
