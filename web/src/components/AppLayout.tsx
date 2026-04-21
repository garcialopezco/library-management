import { Outlet, useNavigate } from "react-router";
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
      <header className="flex items-center justify-between p-4 bg-surface-container-low">
        <span className="font-display text-2xl text-primary">Library</span>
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
