import { Link } from "react-router";
import type { Borrowing } from "../../api/borrowings";
import { ActiveLoanCard } from "../dashboard/ActiveLoanCard";
import { formatShortDate } from "../dashboard/dueDate";

interface BorrowingHistoryCardProps {
  borrowing: Borrowing;
}

export function BorrowingHistoryCard({ borrowing }: BorrowingHistoryCardProps) {
  if (borrowing.status === "active") {
    return <ActiveLoanCard borrowing={borrowing} />;
  }
  return <ReturnedCard borrowing={borrowing} />;
}

function ReturnedCard({ borrowing }: BorrowingHistoryCardProps) {
  const returnedAt = borrowing.returned_at ?? null;

  return (
    <article className="flex h-full flex-col rounded-md bg-surface-container-low p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="font-sans text-[10px] font-bold uppercase tracking-widest text-secondary">
          {borrowing.book.genre}
        </span>
        {returnedAt && (
          <span className="font-sans text-[10px] font-bold uppercase tracking-widest text-on-surface/60">
            Returned · {formatShortDate(returnedAt)}
          </span>
        )}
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
            Returned
          </dt>
          <dd className="mt-1 text-on-surface">
            {returnedAt ? formatShortDate(returnedAt) : ""}
          </dd>
        </div>
      </dl>
    </article>
  );
}
