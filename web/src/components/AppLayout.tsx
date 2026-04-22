import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuthStore } from "../store/authStore";

export default function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between gap-4 p-4 bg-surface-container-low">
        <Link
          to="/books"
          className="font-display text-2xl text-primary rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Library
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-6">
          <NavLink
            to="/books"
            end
            className={({ isActive }) =>
              `font-sans text-sm ${isActive ? "font-semibold text-primary underline underline-offset-4" : "text-on-surface/70 hover:text-primary"}`
            }
          >
            Catalog
          </NavLink>
          {user?.role === "member" && (
            <NavLink
              to="/my-borrowings"
              className={({ isActive }) =>
                `font-sans text-sm ${isActive ? "font-semibold text-primary underline underline-offset-4" : "text-on-surface/70 hover:text-primary"}`
              }
            >
              My borrowings
            </NavLink>
          )}
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `font-sans text-sm ${isActive ? "font-semibold text-primary underline underline-offset-4" : "text-on-surface/70 hover:text-primary"}`
            }
          >
            Dashboard
          </NavLink>
        </nav>
        <div className="flex items-center gap-4">
          {user && <span className="text-on-surface">{user.name}</span>}
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1 rounded-md bg-primary text-surface"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}
