const DAY_MS = 24 * 60 * 60 * 1000;

export interface DueStatus {
  label: string;
  tone: "overdue" | "due-soon" | "on-track";
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

export function formatShortDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function dueStatus(
  dueDateIso: string,
  overdue: boolean,
  now: Date = new Date(),
): DueStatus {
  if (overdue) {
    return { label: "Overdue", tone: "overdue" };
  }

  const due = new Date(dueDateIso);
  due.setHours(0, 0, 0, 0);
  const nowStart = new Date(now);
  nowStart.setHours(0, 0, 0, 0);
  const days = Math.round((due.getTime() - nowStart.getTime()) / DAY_MS);

  if (days <= 0) {
    return { label: "Due today", tone: "due-soon" };
  }
  if (days === 1) {
    return { label: "Due in 1 day", tone: "due-soon" };
  }
  if (days <= 3) {
    return { label: `Due in ${days} days`, tone: "due-soon" };
  }
  return { label: `Due ${formatShortDate(dueDateIso)}`, tone: "on-track" };
}
