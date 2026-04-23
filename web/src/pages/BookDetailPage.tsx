import { Link, useParams } from "react-router";
import { ApiError } from "../api/client";
import { BookCover } from "../features/books/BookCover";
import { DangerZone } from "../features/books/DangerZone";
import { ChevronLeftIcon } from "../features/books/icons";
import { useBook } from "../features/books/useBook";
import { ActiveBorrowingsPanel } from "../features/borrowings/ActiveBorrowingsPanel";
import { BorrowPanel } from "../features/borrowings/BorrowPanel";
import { useAuthStore } from "../store/authStore";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "We could not find that book on our shelves.";
    }
    if (error.status === 401) {
      return "Your session ended. Sign in again to view the book.";
    }
  }
  return "Could not load this book. Check your connection and try again.";
}

export default function BookDetailPage() {
  const params = useParams();
  const bookId = Number(params.id);
  const validId = Number.isInteger(bookId) && bookId > 0;
  const isLibrarian = useAuthStore((state) => state.user?.role) === "librarian";

  const bookQuery = useBook(bookId);

  if (!validId) {
    return (
      <StatusMessage message="That book link is not valid." tone="error" />
    );
  }

  if (bookQuery.isPending) {
    return <StatusMessage message="Loading book..." />;
  }

  if (bookQuery.isError) {
    return (
      <StatusMessage message={errorMessage(bookQuery.error)} tone="error" />
    );
  }

  const book = bookQuery.data;

  return (
    <article className="mx-auto max-w-6xl">
      <nav className="mb-8 font-sans text-sm">
        <Link
          to="/books"
          className="inline-flex items-center gap-1 text-on-surface/70 hover:text-primary"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Catalog
        </Link>
        <span className="mx-2 text-on-surface/40">/</span>
        <span className="text-on-surface/70">{book.genre}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-14 lg:gap-20">
        <div className="mx-auto w-full max-w-sm md:mx-0 md:max-w-none">
          <BookCover book={book} />
        </div>

        <div className="space-y-8">
          <header className="space-y-3">
            <p className="font-sans text-xs uppercase tracking-widest text-secondary">
              {book.genre}
            </p>
            <h1 className="font-display text-4xl leading-tight tracking-tight text-primary sm:text-5xl">
              {book.title}
            </h1>
            <p className="font-sans text-base text-on-surface/70">
              by {book.author}
            </p>
            {isLibrarian ? (
              <Link
                to={`/books/${book.id}/edit`}
                className="inline-flex items-center rounded-md border border-primary/30 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wide text-primary transition-colors hover:bg-primary/5"
              >
                Edit book
              </Link>
            ) : null}
          </header>

          <BorrowPanel book={book} />

          <dl className="grid grid-cols-2 gap-4 border-t border-surface-container-highest pt-6 sm:grid-cols-4">
            <DetailTile label="ISBN" value={book.isbn} />
            <DetailTile label="Genre" value={book.genre} />
            <DetailTile
              label="Total copies"
              value={String(book.total_copies)}
            />
            <DetailTile
              label="Available"
              value={String(book.available_copies)}
            />
          </dl>

          {isLibrarian ? <ActiveBorrowingsPanel bookId={book.id} /> : null}

          {isLibrarian ? <DangerZone book={book} /> : null}
        </div>
      </div>
    </article>
  );
}

interface DetailTileProps {
  label: string;
  value: string;
}

function DetailTile({ label, value }: DetailTileProps) {
  return (
    <div className="rounded-md bg-surface-container-low px-4 py-3">
      <dt className="font-sans text-[10px] font-bold uppercase tracking-widest text-on-surface/50">
        {label}
      </dt>
      <dd className="mt-1 font-sans text-sm text-on-surface">{value}</dd>
    </div>
  );
}

interface StatusMessageProps {
  message: string;
  tone?: "neutral" | "error";
}

function StatusMessage({ message, tone = "neutral" }: StatusMessageProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md border border-dashed border-surface-container-highest bg-surface-container-low px-6 py-12 text-center font-sans text-base ${
        tone === "error" ? "text-error" : "text-on-surface/70"
      }`}
    >
      {message}
    </p>
  );
}
