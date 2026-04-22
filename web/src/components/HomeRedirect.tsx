import { Navigate } from "react-router";
import { useAuthStore } from "../store/authStore";

export default function HomeRedirect() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  if (user.role === "librarian") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Navigate to="/books" replace />;
}
