import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "../store/authStore";

export default function MemberRoute() {
  const user = useAuthStore((state) => state.user);

  if (!user || user.role !== "member") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
