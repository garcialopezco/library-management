import { z } from "zod";

const ISBN_PATTERN = /^(?:[A-Za-z0-9]{10}|[A-Za-z0-9]{13})$/;

export const bookInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title is too long"),
  author: z
    .string()
    .trim()
    .min(1, "Author is required")
    .max(200, "Author is too long"),
  genre: z.string().trim().min(1, "Pick a genre"),
  isbn: z
    .string()
    .trim()
    .regex(ISBN_PATTERN, "ISBN must be 10 or 13 letters or digits"),
  total_copies: z.coerce
    .number()
    .int("Copies must be whole")
    .min(1, "At least 1 copy"),
});

export type BookInput = z.output<typeof bookInputSchema>;
export type BookFormValues = z.input<typeof bookInputSchema>;
