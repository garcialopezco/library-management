import { Link } from "react-router";
import { ApiError } from "../../api/client";
import { ChevronLeftIcon } from "../books/icons";
import type { User } from "../../store/authStore";
import { DashboardStatus } from "./DashboardStatus";
import { firstName } from "./firstName";
import { OverdueMemberRow } from "./OverdueMemberRow";
import { StatTile } from "./StatTile";
import { useLibrarianDashboard } from "./useLibrarianDashboard";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session ended. Sign in again to see the library overview.";
  }
  return "Could not load the library overview. Check your connection and try again.";
}

interface LibrarianDashboardViewProps {
  user: User;
}

export function LibrarianDashboardView({ user }: LibrarianDashboardViewProps) {
  const dashboardQuery = useLibrarianDashboard();
  const data = dashboardQuery.data;
  const membersWithOverdue = data?.members_with_overdue ?? [];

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
          Librarian overview
        </p>
        <h1 className="font-display text-4xl leading-tight tracking-tight text-primary sm:text-5xl">
          Good to see you, {firstName(user.name)}
        </h1>
        <p className="mt-4 font-sans text-base text-on-surface/70">
          Here is how the library is doing today.
        </p>
      </header>

      <section
        aria-labelledby="library-stats-heading"
        className="mb-12"
        aria-busy={dashboardQuery.isFetching}
      >
        <h2 id="library-stats-heading" className="sr-only">
          Library stats
        </h2>
        {dashboardQuery.isPending ? (
          <DashboardStatus message="Loading the library overview..." />
        ) : dashboardQuery.isError ? (
          <DashboardStatus
            role="alert"
            tone="error"
            message={errorMessage(dashboardQuery.error)}
          />
        ) : data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Total copies"
              value={data.total_books}
              hint="Across the whole catalog"
            />
            <StatTile
              label="On loan"
              value={data.total_borrowed}
              hint="Out with members right now"
            />
            <StatTile
              label="Due today"
              value={data.due_today}
              hint="Expect these back before closing"
            />
            <StatTile
              label="Members with overdue"
              value={membersWithOverdue.length}
              hint={
                membersWithOverdue.length === 0
                  ? "Nothing flagged"
                  : "Follow up from the list below"
              }
              tone="alert"
            />
          </div>
        ) : null}
      </section>

      <section aria-labelledby="overdue-members-heading">
        <header className="mb-6 flex items-end justify-between gap-3">
          <h2
            id="overdue-members-heading"
            className="font-display text-2xl text-primary"
          >
            Members with overdue books
          </h2>
        </header>

        <div aria-live="polite">
          {dashboardQuery.isPending ? (
            <DashboardStatus message="Checking who needs a nudge..." />
          ) : dashboardQuery.isError ? null : membersWithOverdue.length ===
            0 ? (
            <DashboardStatus message="No members have overdue books. Enjoy the quiet." />
          ) : (
            <ul className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
              {membersWithOverdue.map((member) => (
                <li key={member.id}>
                  <OverdueMemberRow member={member} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </section>
  );
}
