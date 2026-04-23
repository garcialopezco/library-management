import { Link } from "react-router";
import type { Borrowing } from "../../api/borrowings";
import { dueStatus, formatShortDate } from "../../lib/date";

interface ActiveLoanCardProps {
  borrowing: Borrowing;
}

export function ActiveLoanCard({ borrowing }: ActiveLoanCardProps) {
  const status = dueStatus(borrowing.due_date, borrowing.overdue);

  return (
    <article className="flex h-full flex-col rounded-md bg-surface-container-low p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="font-sans text-[10px] font-bold uppercase tracking-widest text-secondary">
          {borrowing.book.genre}
        </span>
        <StatusBadge status={status} />
      </div>
      <h3 className="font-display text-lg leading-snug text-primary">
        <Link
          to={`/books/${borrowing.book.id}`}
          className="rounded underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {borrowing.book.title}
        </Link>
      </h3>
      <p className="mt-1 font-sans text-sm text-on-surface/70">
        {borrowing.book.author}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-surface-container-highest pt-4 font-sans text-xs">
        <div>
          <dt className="font-bold uppercase tracking-widest text-on-surface/50">
            Borrowed
          </dt>
          <dd className="mt-1 text-on-surface">
            {formatShortDate(borrowing.borrowed_at)}
          </dd>
        </div>
        <div>
          <dt className="font-bold uppercase tracking-widest text-on-surface/50">
            Due
          </dt>
          <dd className="mt-1 text-on-surface">
            {formatShortDate(borrowing.due_date)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

interface StatusBadgeProps {
  status: { label: string; tone: "overdue" | "due-soon" | "on-track" };
}

function StatusBadge({ status }: StatusBadgeProps) {
  if (status.tone === "on-track") {
    return (
      <span className="font-sans text-[10px] font-semibold uppercase tracking-widest text-on-surface/60">
        {status.label}
      </span>
    );
  }

  const tone =
    status.tone === "overdue"
      ? "bg-error text-surface"
      : "bg-secondary/15 text-secondary";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-widest ${tone}`}
    >
      {status.label}
    </span>
  );
}
