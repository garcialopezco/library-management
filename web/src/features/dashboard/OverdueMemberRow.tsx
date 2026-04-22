import type { MemberWithOverdue } from "../../api/dashboard";

interface OverdueMemberRowProps {
  member: MemberWithOverdue;
}

export function OverdueMemberRow({ member }: OverdueMemberRowProps) {
  const label = member.overdue_count === 1 ? "book" : "books";

  return (
    <article className="flex items-center justify-between gap-4 rounded-md bg-surface-container-low p-4">
      <div className="min-w-0">
        <p className="truncate font-sans text-sm font-semibold text-on-surface">
          {member.name}
        </p>
        <p className="truncate font-sans text-xs text-on-surface/60">
          {member.email_address}
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center rounded-md bg-error px-2.5 py-1 font-sans text-[11px] font-bold uppercase tracking-wide text-surface">
        {member.overdue_count} {label}
      </span>
    </article>
  );
}
