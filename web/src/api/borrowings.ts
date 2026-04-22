import { z } from "zod";
import { bookSchema } from "./books";
import { apiFetch } from "./client";

export const borrowingSchema = z.object({
  id: z.number().int(),
  user_id: z.number().int(),
  book_id: z.number().int(),
  borrowed_at: z.string(),
  due_date: z.string(),
  returned_at: z.string().nullable().optional(),
  overdue: z.boolean(),
  status: z.enum(["active", "returned"]),
  book: bookSchema,
  created_at: z.string().optional(),
});

const paginationMetaSchema = z.object({
  page: z.number().int(),
  per_page: z.number().int(),
  total: z.number().int(),
});

const borrowingListSchema = z.object({
  data: z.array(borrowingSchema),
  meta: paginationMetaSchema,
});

export type Borrowing = z.infer<typeof borrowingSchema>;
export type BorrowingList = z.infer<typeof borrowingListSchema>;

export type BorrowingStatus = "active" | "returned";

export async function listBorrowings(
  params: { status?: BorrowingStatus } = {},
  signal?: AbortSignal,
): Promise<BorrowingList> {
  const search = new URLSearchParams();
  if (params.status) {
    search.set("status", params.status);
  }
  const qs = search.toString();
  const data = await apiFetch<unknown>(
    `/api/v1/borrowings${qs ? `?${qs}` : ""}`,
    { signal },
  );
  return borrowingListSchema.parse(data);
}

export async function createBorrowing(bookId: number): Promise<Borrowing> {
  const data = await apiFetch<unknown>("/api/v1/borrowings", {
    method: "POST",
    body: { book_id: bookId },
  });
  return borrowingSchema.parse(data);
}
