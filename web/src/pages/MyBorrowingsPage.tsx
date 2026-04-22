import { useState } from "react";
import { Link } from "react-router";
import { ApiError } from "../api/client";
import { BorrowingHistoryCard } from "../features/borrowings/BorrowingHistoryCard";
import {
  useMyBorrowings,
  type MyBorrowingsTab,
} from "../features/borrowings/useMyBorrowings";
import { ChevronLeftIcon } from "../features/books/icons";
import { DashboardStatus } from "../features/dashboard/DashboardStatus";

const TABS: ReadonlyArray<{ value: MyBorrowingsTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "returned", label: "Returned" },
];

const EMPTY_MESSAGES: Record<MyBorrowingsTab, string> = {
  all: "You haven't borrowed anything yet. Browse the catalog to pick your first read.",
  active: "No active loans right now. Head to the catalog to borrow a book.",
  returned: "No returns yet. Books you bring back will show up here.",
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session ended. Sign in again to see your history.";
  }
  return "Could not load your history. Check your connection and try again.";
}

export default function MyBorrowingsPage() {
  const [tab, setTab] = useState<MyBorrowingsTab>("all");
  const borrowingsQuery = useMyBorrowings(tab);
  const borrowings = borrowingsQuery.data?.data ?? [];

  return (
    <section className="mx-auto max-w-6xl">
      <nav className="mb-8 font-sans text-sm">
        <Link
          to="/books"
          className="inline-flex items-center gap-1 text-on-surface/70 hover:text-primary"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Catalog
        </Link>
        <span className="mx-2 text-on-surface/40">/</span>
        <Link to="/dashboard" className="text-on-surface/70 hover:text-primary">
          Dashboard
        </Link>
        <span className="mx-2 text-on-surface/40">/</span>
        <span className="text-on-surface/70">My borrowings</span>
      </nav>

      <header className="mb-10 max-w-2xl">
        <h1 className="font-display text-4xl leading-tight tracking-tight text-primary sm:text-5xl">
          My borrowings
        </h1>
        <p className="mt-4 font-sans text-base text-on-surface/70">
          Every book you've borrowed, past and present.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Filter borrowings"
        className="mb-8 flex w-max items-center rounded-full bg-surface-container-low p-1.5 shadow-sm"
      >
        {TABS.map((t) => {
          const selected = tab === t.value;
          return (
            <button
              key={t.value}
              role="tab"
              type="button"
              id={`tab-${t.value}`}
              aria-selected={selected}
              aria-controls={`panel-${t.value}`}
              onClick={() => setTab(t.value)}
              className={`rounded-full px-5 py-2 font-sans text-sm uppercase tracking-wide transition-colors ${
                selected
                  ? "bg-surface font-semibold text-primary shadow"
                  : "font-medium text-on-surface/70 hover:text-primary"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        key={tab}
        aria-live="polite"
        aria-busy={borrowingsQuery.isFetching}
      >
        {borrowingsQuery.isPending ? (
          <DashboardStatus message="Loading your history..." />
        ) : borrowingsQuery.isError ? (
          <DashboardStatus
            role="alert"
            tone="error"
            message={errorMessage(borrowingsQuery.error)}
          />
        ) : borrowings.length === 0 ? (
          <DashboardStatus message={EMPTY_MESSAGES[tab]} />
        ) : (
          <ul className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {borrowings.map((item) => (
              <li key={item.id}>
                <BorrowingHistoryCard borrowing={item} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
