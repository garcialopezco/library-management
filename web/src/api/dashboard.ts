import { z } from "zod";
import { borrowingSchema } from "./borrowings";
import { apiFetch } from "./client";

const memberDashboardSchema = z.object({
  active_borrowings: z.array(borrowingSchema),
});

const memberWithOverdueSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  email_address: z.string(),
  overdue_count: z.number().int().nonnegative(),
});

const librarianDashboardSchema = z.object({
  total_books: z.number().int().nonnegative(),
  total_borrowed: z.number().int().nonnegative(),
  due_today: z.number().int().nonnegative(),
  members_with_overdue: z.array(memberWithOverdueSchema),
});

export type MemberDashboard = z.infer<typeof memberDashboardSchema>;
export type LibrarianDashboard = z.infer<typeof librarianDashboardSchema>;
export type MemberWithOverdue = z.infer<typeof memberWithOverdueSchema>;

export async function getMemberDashboard(
  signal?: AbortSignal,
): Promise<MemberDashboard> {
  const data = await apiFetch<unknown>("/api/v1/dashboard/member", { signal });
  return memberDashboardSchema.parse(data);
}

export async function getLibrarianDashboard(
  signal?: AbortSignal,
): Promise<LibrarianDashboard> {
  const data = await apiFetch<unknown>("/api/v1/dashboard/librarian", {
    signal,
  });
  return librarianDashboardSchema.parse(data);
}
