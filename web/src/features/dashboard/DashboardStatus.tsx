interface DashboardStatusProps {
  message: string;
  role?: "status" | "alert";
  tone?: "neutral" | "error";
}

export function DashboardStatus({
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
