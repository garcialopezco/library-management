import { useState } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/client";
import { BorrowingHistoryCard } from "../borrowings/BorrowingHistoryCard";
import {
  useMyBorrowings,
  type MyBorrowingsTab,
} from "../borrowings/useMyBorrowings";
import { ChevronLeftIcon } from "../books/icons";
import type { User } from "../../store/authStore";
import { DashboardStatus } from "./DashboardStatus";
import { firstName } from "./firstName";

const TABS: ReadonlyArray<{ value: MyBorrowingsTab; label: string }> = [
  { value: "active", label: "Active" },
  { value: "returned", label: "Returned" },
  { value: "all", label: "All" },
];

const EMPTY_MESSAGES: Record<MyBorrowingsTab, string> = {
  all: "You haven't borrowed anything yet. Browse the catalog to pick your first read.",
  active: "No active loans right now. Head to the catalog to borrow a book.",
  returned: "No returns yet. Books you bring back will show up here.",
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session ended. Sign in again to see your reading room.";
  }
  return "Could not load your reading room. Check your connection and try again.";
}

interface MemberDashboardViewProps {
  user: User;
}

export function MemberDashboardView({ user }: MemberDashboardViewProps) {
  const [tab, setTab] = useState<MyBorrowingsTab>("active");
  const activeQuery = useMyBorrowings("active");
  const listQuery = useMyBorrowings(tab);
  const items = listQuery.data?.data ?? [];
  const activeCount = activeQuery.data?.data.length ?? 0;

  const subtitle = activeQuery.isPending
    ? "Pulling your current loans..."
    : activeQuery.isError
      ? "Here is your reading history."
      : activeCount === 0
        ? "You have no active loans right now. Browse the catalog to pick your next read."
        : `You have ${activeCount === 1 ? "1 book" : `${activeCount} books`} out on loan.`;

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
        <span className="text-on-surface/70">Dashboard</span>
      </nav>

      <header className="mb-10 max-w-2xl">
        <p className="mb-3 font-sans text-xs font-bold uppercase tracking-widest text-secondary">
          Member status: active
        </p>
        <h1 className="font-display text-4xl leading-tight tracking-tight text-primary sm:text-5xl">
          Welcome back, {firstName(user.name)}
        </h1>
        <p className="mt-4 font-sans text-base text-on-surface/70">
          {subtitle}
        </p>
      </header>

      <section aria-labelledby="loans-heading">
        <header className="mb-6">
          <h2 id="loans-heading" className="font-display text-2xl text-primary">
            Your loans
          </h2>
        </header>

        <div
          role="tablist"
          aria-label="Filter borrowings"
          className="mb-6 flex w-max items-center rounded-full bg-surface-container-low p-1.5 shadow-sm"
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
          aria-busy={listQuery.isFetching}
        >
          {listQuery.isPending ? (
            <DashboardStatus message="Loading your loans..." />
          ) : listQuery.isError ? (
            <DashboardStatus
              role="alert"
              tone="error"
              message={errorMessage(listQuery.error)}
            />
          ) : items.length === 0 ? (
            <DashboardStatus message={EMPTY_MESSAGES[tab]} />
          ) : (
            <ul className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.id}>
                  <BorrowingHistoryCard borrowing={item} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </section>
  );
}
