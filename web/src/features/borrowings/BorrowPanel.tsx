import { useId } from "react";
import { Link } from "react-router";
import type { Book } from "../../api/books";
import { ApiError } from "../../api/client";
import { formatShortDate } from "../../lib/date";
import { useAuthStore } from "../../store/authStore";
import { useActiveBorrowings } from "./useActiveBorrowings";
import { useCreateBorrowing } from "./useCreateBorrowing";

interface BorrowPanelProps {
  book: Book;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 422) {
    const data = error.data as { errors?: unknown };
    if (Array.isArray(data?.errors) && typeof data.errors[0] === "string") {
      return data.errors[0];
    }
    return "We could not borrow this book. Please try again.";
  }
  return "Something went wrong. Please try again.";
}

export function BorrowPanel({ book }: BorrowPanelProps) {
  const user = useAuthStore((state) => state.user);
  const isMember = user?.role === "member";
  const available = book.available_copies > 0;

  const activeBorrowings = useActiveBorrowings({ enabled: isMember });
  const createBorrowing = useCreateBorrowing(book.id);

  const availabilityId = useId();
  const alreadyBorrowedId = useId();

  const alreadyBorrowed = (activeBorrowings.data?.data ?? []).some(
    (borrowing) => borrowing.book_id === book.id,
  );

  if (!isMember) {
    return (
      <div className="rounded-md border border-surface-container-highest bg-surface-container-low px-5 py-4 font-sans text-sm text-on-surface/70">
        Librarians do not borrow from the catalog. Members can borrow this book
        from their own account.
      </div>
    );
  }

  const disabled =
    !available ||
    alreadyBorrowed ||
    createBorrowing.isPending ||
    activeBorrowings.isLoading;

  const buttonLabel = createBorrowing.isPending ? "Borrowing..." : "Borrow";
  const borrowing = createBorrowing.data;

  const describedBy = !available
    ? availabilityId
    : alreadyBorrowed && !borrowing
      ? alreadyBorrowedId
      : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <AvailabilityPill available={available} />
        <p id={availabilityId} className="font-sans text-sm text-on-surface/70">
          {available
            ? `${book.available_copies} of ${book.total_copies} available`
            : "All copies are on loan"}
        </p>
      </div>

      <button
        type="button"
        onClick={() => createBorrowing.mutate()}
        disabled={disabled}
        aria-describedby={describedBy}
        className="w-full rounded-md bg-primary px-6 py-3 font-sans text-base font-semibold text-surface shadow-sm transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-on-surface/20 sm:w-auto"
      >
        {buttonLabel}
      </button>

      {alreadyBorrowed && !borrowing ? (
        <p
          id={alreadyBorrowedId}
          role="status"
          className="font-sans text-sm text-on-surface/70"
        >
          You already have this book borrowed. Return it before borrowing
          another copy.
        </p>
      ) : null}

      {borrowing ? (
        <div className="space-y-2">
          <p
            role="status"
            className="rounded-md border border-primary/20 bg-primary/5 px-4 py-3 font-sans text-sm text-primary"
          >
            Borrowed. Due {formatShortDate(borrowing.due_date)}.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 font-sans text-sm text-primary underline-offset-4 hover:underline"
          >
            See your loans →
          </Link>
        </div>
      ) : null}

      {createBorrowing.isError ? (
        <p
          role="alert"
          className="rounded-md border border-error/30 bg-error/5 px-4 py-3 font-sans text-sm text-error"
        >
          {errorMessage(createBorrowing.error)}
        </p>
      ) : null}
    </div>
  );
}

function AvailabilityPill({ available }: { available: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-sm px-3 py-1 font-sans text-xs font-bold uppercase tracking-widest ${
        available ? "bg-primary/10 text-primary" : "bg-error/10 text-error"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          available ? "bg-secondary" : "bg-error"
        }`}
        aria-hidden="true"
      />
      {available ? "Available" : "Unavailable"}
    </span>
  );
}
