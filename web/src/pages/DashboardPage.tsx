import { Navigate } from "react-router";
import { ApiError } from "../api/client";
import { ActiveLoanCard } from "../features/dashboard/ActiveLoanCard";
import { useMemberDashboard } from "../features/dashboard/useMemberDashboard";
import { useAuthStore } from "../store/authStore";

function firstName(fullName: string): string {
  return fullName.split(" ")[0] || fullName;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session ended. Sign in again to see your reading room.";
  }
  return "Could not load your reading room. Check your connection and try again.";
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const dashboardQuery = useMemberDashboard();

  if (user?.role === "librarian") {
    return <Navigate to="/books" replace />;
  }

  if (!user) {
    return null;
  }

  const borrowings = dashboardQuery.data?.active_borrowings ?? [];
  const total = borrowings.length;

  return (
    <section className="mx-auto max-w-6xl">
      <header className="mb-10 max-w-2xl">
        <p className="mb-3 font-sans text-xs font-bold uppercase tracking-widest text-secondary">
          Member status: active
        </p>
        <h1 className="font-display text-4xl leading-tight tracking-tight text-primary sm:text-5xl">
          Welcome back, {firstName(user.name)}
        </h1>
        <p className="mt-4 font-sans text-base text-on-surface/70">
          {dashboardQuery.isPending
            ? "Pulling your current loans..."
            : total === 0
              ? "You have no active loans right now. Browse the catalog to pick your next read."
              : `You have ${total === 1 ? "1 book" : `${total} books`} out on loan.`}
        </p>
      </header>

      <section aria-labelledby="active-loans-heading">
        <header className="mb-6 flex items-end justify-between gap-3">
          <h2
            id="active-loans-heading"
            className="font-display text-2xl text-primary"
          >
            Active loans
          </h2>
        </header>

        <div aria-live="polite" aria-busy={dashboardQuery.isFetching}>
          {dashboardQuery.isPending ? (
            <DashboardStatus message="Loading your loans..." />
          ) : dashboardQuery.isError ? (
            <DashboardStatus
              role="alert"
              tone="error"
              message={errorMessage(dashboardQuery.error)}
            />
          ) : borrowings.length === 0 ? (
            <DashboardStatus message="No active loans. Head to the catalog to borrow a book." />
          ) : (
            <ul className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {borrowings.map((borrowing) => (
                <li key={borrowing.id}>
                  <ActiveLoanCard borrowing={borrowing} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </section>
  );
}

interface DashboardStatusProps {
  message: string;
  role?: "status" | "alert";
  tone?: "neutral" | "error";
}

function DashboardStatus({
  message,
  role = "status",
  tone = "neutral",
}: DashboardStatusProps) {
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
