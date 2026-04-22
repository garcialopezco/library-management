import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { createBook, updateBook, type Book } from "../../api/books";
import { ApiError } from "../../api/client";
import { GENRES } from "./constants";
import { bookQueryKey } from "./useBook";
import {
  bookInputSchema,
  type BookFormValues,
  type BookInput,
} from "./schemas";

interface BookFormProps {
  book?: Book;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Only librarians can manage the catalog.";
    }
    if (error.status === 404) {
      return "That book is no longer in the catalog.";
    }
    if (
      error.data &&
      typeof error.data === "object" &&
      "errors" in error.data &&
      Array.isArray((error.data as { errors: unknown }).errors)
    ) {
      const errors = (error.data as { errors: string[] }).errors;
      return errors[0] ?? "Could not save the book. Try again.";
    }
  }
  return "Could not reach the library. Check your connection and try again.";
}

export function BookForm({ book }: BookFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = Boolean(book);

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<BookFormValues, unknown, BookInput>({
    resolver: zodResolver(bookInputSchema),
    defaultValues: book
      ? {
          title: book.title,
          author: book.author,
          genre: book.genre,
          isbn: book.isbn,
          total_copies: book.total_copies,
        }
      : {
          title: "",
          author: "",
          genre: "",
          isbn: "",
          total_copies: 1,
        },
  });

  const mutation = useMutation({
    mutationFn: (input: BookInput) =>
      book ? updateBook(book.id, input) : createBook(input),
    onSuccess: (saved) => {
      queryClient.setQueryData(bookQueryKey(saved.id), saved);
      queryClient.invalidateQueries({ queryKey: ["books"] });
      navigate(`/books/${saved.id}`);
    },
  });

  const onSubmit = (values: BookInput) => mutation.mutate(values);

  const inputClass =
    "w-full rounded-md border-0 bg-surface-container-low py-4 px-4 font-sans text-base text-on-surface placeholder:text-on-surface/40 focus:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary/30";
  const labelClass =
    "block font-sans text-[11px] font-semibold uppercase tracking-wider text-on-surface/70";

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="book-title" className={labelClass}>
          Title
        </label>
        <input
          id="book-title"
          type="text"
          placeholder="e.g. The Decline and Fall of the Roman Empire"
          aria-invalid={errors.title ? "true" : "false"}
          aria-describedby={errors.title ? "book-title-error" : undefined}
          className={inputClass}
          {...field("title")}
        />
        {errors.title ? (
          <p
            id="book-title-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errors.title.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="book-author" className={labelClass}>
          Author
        </label>
        <input
          id="book-author"
          type="text"
          placeholder="e.g. Edward Gibbon"
          aria-invalid={errors.author ? "true" : "false"}
          aria-describedby={errors.author ? "book-author-error" : undefined}
          className={inputClass}
          {...field("author")}
        />
        {errors.author ? (
          <p
            id="book-author-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errors.author.message}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="book-genre" className={labelClass}>
            Genre
          </label>
          <select
            id="book-genre"
            aria-invalid={errors.genre ? "true" : "false"}
            aria-describedby={errors.genre ? "book-genre-error" : undefined}
            className={inputClass}
            {...field("genre")}
          >
            <option value="">Select a genre</option>
            {GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
          {errors.genre ? (
            <p
              id="book-genre-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {errors.genre.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="book-copies" className={labelClass}>
            Copies
          </label>
          <input
            id="book-copies"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="1"
            aria-invalid={errors.total_copies ? "true" : "false"}
            aria-describedby={
              errors.total_copies ? "book-copies-error" : undefined
            }
            className={inputClass}
            {...field("total_copies")}
          />
          {errors.total_copies ? (
            <p
              id="book-copies-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {errors.total_copies.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="book-isbn" className={labelClass}>
          ISBN
        </label>
        <input
          id="book-isbn"
          type="text"
          placeholder="978..."
          aria-invalid={errors.isbn ? "true" : "false"}
          aria-describedby={errors.isbn ? "book-isbn-error" : undefined}
          className={inputClass}
          {...field("isbn")}
        />
        {errors.isbn ? (
          <p
            id="book-isbn-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errors.isbn.message}
          </p>
        ) : null}
      </div>

      {mutation.isError ? (
        <p role="alert" className="text-sm text-error">
          {errorMessage(mutation.error)}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-4 pt-4 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={() =>
            book ? navigate(`/books/${book.id}`) : navigate("/books")
          }
          className="rounded-md px-6 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-on-surface/70 transition-colors hover:text-primary"
        >
          {isEdit ? "Cancel" : "Discard"}
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-md bg-primary px-6 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-surface transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {mutation.isPending
            ? isEdit
              ? "Saving..."
              : "Saving..."
            : isEdit
              ? "Save changes"
              : "Add to catalog"}
        </button>
      </div>
    </form>
  );
}
