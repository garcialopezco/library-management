import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "../store/authStore";

export default function LibrarianRoute() {
  const user = useAuthStore((state) => state.user);

  if (!user || user.role !== "librarian") {
    return <Navigate to="/books" replace />;
  }

  return <Outlet />;
}
