import { LibrarianDashboardView } from "../features/dashboard/LibrarianDashboardView";
import { MemberDashboardView } from "../features/dashboard/MemberDashboardView";
import { useAuthStore } from "../store/authStore";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  if (user.role === "librarian") {
    return <LibrarianDashboardView user={user} />;
  }

  return <MemberDashboardView user={user} />;
}
