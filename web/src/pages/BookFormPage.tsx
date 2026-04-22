import { Link, useParams } from "react-router";
import { ApiError } from "../api/client";
import { BookForm } from "../features/books/BookForm";
import { ChevronLeftIcon } from "../features/books/icons";
import { useBook } from "../features/books/useBook";

interface BookFormPageProps {
  mode: "create" | "edit";
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "We could not find that book on our shelves.";
    }
    if (error.status === 401) {
      return "Your session ended. Sign in again to edit the book.";
    }
  }
  return "Could not load this book. Check your connection and try again.";
}

export default function BookFormPage({ mode }: BookFormPageProps) {
  if (mode === "create") {
    return (
      <Shell title="Add a new book" subtitle="Record a title for the catalog.">
        <BookForm />
      </Shell>
    );
  }

  return <EditBookPage />;
}

function EditBookPage() {
  const params = useParams();
  const bookId = Number(params.id);
  const validId = Number.isInteger(bookId) && bookId > 0;

  const bookQuery = useBook(validId ? bookId : 0);

  if (!validId) {
    return (
      <Shell title="Edit book">
        <StatusMessage tone="error" message="That book link is not valid." />
      </Shell>
    );
  }

  if (bookQuery.isPending) {
    return (
      <Shell title="Edit book">
        <StatusMessage message="Loading book..." />
      </Shell>
    );
  }

  if (bookQuery.isError) {
    return (
      <Shell title="Edit book">
        <StatusMessage tone="error" message={errorMessage(bookQuery.error)} />
      </Shell>
    );
  }

  const book = bookQuery.data;

  return (
    <Shell
      title={`Edit ${book.title}`}
      subtitle="Update the bibliographic details for this title."
      backTo={`/books/${book.id}`}
      backLabel="Back to book"
    >
      <BookForm book={book} />
    </Shell>
  );
}

interface ShellProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  children: React.ReactNode;
}

function Shell({
  title,
  subtitle,
  backTo = "/books",
  backLabel = "Back to catalog",
  children,
}: ShellProps) {
  return (
    <article className="mx-auto max-w-3xl">
      <nav className="mb-6 font-sans text-sm">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1 text-on-surface/70 hover:text-primary"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          {backLabel}
        </Link>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-4xl tracking-tight text-primary sm:text-5xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-3 font-sans text-base text-on-surface/70">
            {subtitle}
          </p>
        ) : null}
      </header>

      <div className="rounded-md bg-surface-container-low p-6 sm:p-10">
        {children}
      </div>
    </article>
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
