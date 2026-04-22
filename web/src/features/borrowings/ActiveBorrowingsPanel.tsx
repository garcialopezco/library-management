import type { Borrowing } from "../../api/borrowings";
import { ApiError } from "../../api/client";
import { dueStatus, formatShortDate } from "../dashboard/dueDate";
import { useBookBorrowings } from "./useBookBorrowings";
import { useReturnBorrowing } from "./useReturnBorrowing";

interface ActiveBorrowingsPanelProps {
  bookId: number;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session ended. Sign in again.";
    }
    if (error.status === 422) {
      const data = error.data as { errors?: unknown };
      if (Array.isArray(data?.errors) && typeof data.errors[0] === "string") {
        return data.errors[0];
      }
    }
  }
  return "Could not complete the return. Please try again.";
}

export function ActiveBorrowingsPanel({ bookId }: ActiveBorrowingsPanelProps) {
  const borrowingsQuery = useBookBorrowings(bookId, { enabled: true });
  const returnMutation = useReturnBorrowing(bookId);

  return (
    <section
      aria-labelledby="active-borrowings-heading"
      className="space-y-4 rounded-md border border-surface-container-highest bg-surface-container-low p-5"
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2
          id="active-borrowings-heading"
          className="font-display text-xl text-primary"
        >
          Active borrowings
        </h2>
        {borrowingsQuery.data ? (
          <p className="font-sans text-xs uppercase tracking-widest text-on-surface/50">
            {borrowingsQuery.data.meta.total}{" "}
            {borrowingsQuery.data.meta.total === 1 ? "copy out" : "copies out"}
          </p>
        ) : null}
      </header>

      {borrowingsQuery.isPending ? (
        <p role="status" className="font-sans text-sm text-on-surface/70">
          Loading active borrowings...
        </p>
      ) : null}

      {borrowingsQuery.isError ? (
        <p
          role="alert"
          className="rounded-md border border-error/30 bg-error/5 px-4 py-3 font-sans text-sm text-error"
        >
          {errorMessage(borrowingsQuery.error)}
        </p>
      ) : null}

      {borrowingsQuery.data && borrowingsQuery.data.data.length === 0 ? (
        <p
          role="status"
          className="rounded-md border border-dashed border-surface-container-highest bg-surface px-4 py-6 text-center font-sans text-sm text-on-surface/70"
        >
          No one has this book out right now.
        </p>
      ) : null}

      {borrowingsQuery.data && borrowingsQuery.data.data.length > 0 ? (
        <ul className="divide-y divide-surface-container-highest">
          {borrowingsQuery.data.data.map((borrowing) => (
            <BorrowingRow
              key={borrowing.id}
              borrowing={borrowing}
              onReturn={() => returnMutation.mutate(borrowing.id)}
              returning={
                returnMutation.isPending &&
                returnMutation.variables === borrowing.id
              }
              disabled={returnMutation.isPending}
            />
          ))}
        </ul>
      ) : null}

      {returnMutation.isError ? (
        <p
          role="alert"
          className="rounded-md border border-error/30 bg-error/5 px-4 py-3 font-sans text-sm text-error"
        >
          {errorMessage(returnMutation.error)}
        </p>
      ) : null}
    </section>
  );
}

interface BorrowingRowProps {
  borrowing: Borrowing;
  onReturn: () => void;
  returning: boolean;
  disabled: boolean;
}

function BorrowingRow({
  borrowing,
  onReturn,
  returning,
  disabled,
}: BorrowingRowProps) {
  const status = dueStatus(borrowing.due_date, borrowing.overdue);

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-sans text-base text-on-surface">
          {borrowing.user.name}
        </p>
        <p className="truncate font-sans text-xs text-on-surface/60">
          {borrowing.user.email_address}
        </p>
        <p className="mt-1 font-sans text-xs text-on-surface/70">
          Borrowed {formatShortDate(borrowing.borrowed_at)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center rounded-sm px-2 py-1 font-sans text-xs font-bold uppercase tracking-widest ${
            status.tone === "overdue"
              ? "bg-error/10 text-error"
              : status.tone === "due-soon"
                ? "bg-secondary/10 text-secondary"
                : "font-semibold text-on-surface/70"
          }`}
        >
          {status.label}
        </span>
        <button
          type="button"
          onClick={onReturn}
          disabled={disabled}
          className="rounded-md border border-primary/30 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wide text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {returning ? "Returning..." : "Mark returned"}
        </button>
      </div>
    </li>
  );
}
