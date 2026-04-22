import { GENRES } from "./constants";

interface GenreFilterProps {
  selected: string;
  onSelect: (genre: string) => void;
}

export function GenreFilter({ selected, onSelect }: GenreFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter by genre"
      className="no-scrollbar flex gap-3 overflow-x-auto pb-2 pt-1"
    >
      <GenreChip
        label="All genres"
        active={selected === ""}
        onClick={() => onSelect("")}
      />
      {GENRES.map((genre) => (
        <GenreChip
          key={genre}
          label={genre}
          active={selected === genre}
          onClick={() => onSelect(genre)}
        />
      ))}
    </div>
  );
}

interface GenreChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

function GenreChip({ label, active, onClick }: GenreChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-5 py-2 font-sans text-sm font-medium tracking-wide transition-colors ${
        active
          ? "bg-primary text-surface shadow-sm"
          : "bg-surface-container-low text-on-surface hover:bg-surface-container-high"
      }`}
    >
      {label}
    </button>
  );
}
