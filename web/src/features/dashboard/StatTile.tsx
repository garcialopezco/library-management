interface StatTileProps {
  label: string;
  value: number;
  tone?: "neutral" | "alert";
  hint?: string;
}

const formatter = new Intl.NumberFormat();

export function StatTile({
  label,
  value,
  tone = "neutral",
  hint,
}: StatTileProps) {
  const isAlert = tone === "alert" && value > 0;

  return (
    <article
      className={`rounded-md p-5 ${
        isAlert
          ? "bg-error/10 text-error"
          : "bg-surface-container-low text-on-surface"
      }`}
    >
      <p
        className={`font-sans text-[10px] font-bold uppercase tracking-widest ${
          isAlert ? "text-error" : "text-on-surface/60"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-3 font-display text-4xl leading-none ${
          isAlert ? "text-error" : "text-primary"
        }`}
      >
        {formatter.format(value)}
      </p>
      {hint ? (
        <p
          className={`mt-2 font-sans text-xs ${
            isAlert ? "text-error/80" : "text-on-surface/60"
          }`}
        >
          {hint}
        </p>
      ) : null}
    </article>
  );
}
