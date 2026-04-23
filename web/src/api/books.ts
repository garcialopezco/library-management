import { z } from "zod";
import type { BookInput } from "../features/books/schemas";
import { apiFetch } from "./client";

export const bookSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  author: z.string(),
  genre: z.string(),
  isbn: z.string(),
  total_copies: z.number().int().nonnegative(),
  available_copies: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string(),
});

const paginationMetaSchema = z.object({
  page: z.number().int(),
  per_page: z.number().int(),
  total: z.number().int(),
});

const bookListSchema = z.object({
  data: z.array(bookSchema),
  meta: paginationMetaSchema,
});

export type Book = z.infer<typeof bookSchema>;
export type BookList = z.infer<typeof bookListSchema>;

export type SearchField = "title" | "author";

export interface ListBooksParams {
  query?: string;
  field?: SearchField;
  genre?: string;
  per_page?: number;
}

function buildQueryString(params: ListBooksParams): string {
  const search = new URLSearchParams();
  const trimmed = params.query?.trim();
  if (trimmed) {
    search.set(params.field ?? "title", trimmed);
  }
  if (params.genre) {
    search.set("genre", params.genre);
  }
  if (params.per_page !== undefined) {
    search.set("per_page", String(params.per_page));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function listBooks(
  params: ListBooksParams = {},
  signal?: AbortSignal,
): Promise<BookList> {
  const data = await apiFetch<unknown>(
    `/api/v1/books${buildQueryString(params)}`,
    { signal },
  );
  return bookListSchema.parse(data);
}

export async function getBook(id: number, signal?: AbortSignal): Promise<Book> {
  const data = await apiFetch<unknown>(`/api/v1/books/${id}`, { signal });
  return bookSchema.parse(data);
}

export async function createBook(input: BookInput): Promise<Book> {
  const data = await apiFetch<unknown>("/api/v1/books", {
    method: "POST",
    body: input,
  });
  return bookSchema.parse(data);
}

export async function updateBook(id: number, input: BookInput): Promise<Book> {
  const data = await apiFetch<unknown>(`/api/v1/books/${id}`, {
    method: "PATCH",
    body: input,
  });
  return bookSchema.parse(data);
}

export async function deleteBook(id: number): Promise<void> {
  await apiFetch<null>(`/api/v1/books/${id}`, { method: "DELETE" });
}
