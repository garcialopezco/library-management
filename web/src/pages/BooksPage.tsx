import { useDeferredValue, useState } from "react";
import { Link } from "react-router";
import type { SearchField } from "../api/books";
import { ApiError } from "../api/client";
import { BookCard } from "../features/books/BookCard";
import { GenreFilter } from "../features/books/GenreFilter";
import { SearchBar } from "../features/books/SearchBar";
import { useBooks } from "../features/books/useBooks";
import { useAuthStore } from "../store/authStore";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session ended. Sign in again to browse the catalog.";
  }
  return "Could not load the catalog. Check your connection and try again.";
}

export default function BooksPage() {
  const [query, setQuery] = useState("");
  const [field, setField] = useState<SearchField>("title");
  const [genre, setGenre] = useState("");
  const role = useAuthStore((state) => state.user?.role);
  const isLibrarian = role === "librarian";

  const deferredQuery = useDeferredValue(query);
  const trimmedQuery = deferredQuery.trim();

  const booksQuery = useBooks({
    query: trimmedQuery,
    field,
    genre: genre || undefined,
    per_page: 100,
  });

  const hasFilters = trimmedQuery.length > 0 || genre !== "";
  const books = booksQuery.data?.data ?? [];

  return (
    <section>
      <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
            The collection
          </h1>
          <p className="mt-3 font-sans text-base text-on-surface/70">
            Browse every title on our shelves. Search by name or author, or
            narrow down by genre.
          </p>
        </div>
        {isLibrarian ? (
          <Link
            to="/books/new"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-5 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-surface transition-opacity hover:opacity-95"
          >
            Add book
          </Link>
        ) : null}
      </header>

      <div className="mb-6 space-y-5">
        <SearchBar
          query={query}
          field={field}
          onQueryChange={setQuery}
          onFieldChange={setField}
        />
        <GenreFilter selected={genre} onSelect={setGenre} />
      </div>

      <div aria-live="polite" aria-busy={booksQuery.isFetching}>
        {booksQuery.isPending ? (
          <BooksStatus message="Loading books..." />
        ) : booksQuery.isError ? (
          <BooksStatus
            role="alert"
            tone="error"
            message={errorMessage(booksQuery.error)}
          />
        ) : books.length === 0 ? (
          <BooksStatus
            message={
              hasFilters
                ? "No books match those filters. Try a different keyword or genre."
                : "The catalog is empty. Ask a librarian to add new titles."
            }
          />
        ) : (
          <ul className="grid list-none grid-cols-1 gap-10 gap-y-12 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book) => (
              <li key={book.id}>
                <BookCard book={book} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

interface BooksStatusProps {
  message: string;
  role?: "status" | "alert";
  tone?: "neutral" | "error";
}

function BooksStatus({
  message,
  role = "status",
  tone = "neutral",
}: BooksStatusProps) {
  return (
    <p
      role={role}
      className={`rounded-md border border-dashed border-surface-container-highest bg-surface-container-low px-6 py-12 text-center font-sans text-base ${
        tone === "error" ? "text-error" : "text-on-surface/70"
      }`}
    >
      {message}
    </p>
  );
}
