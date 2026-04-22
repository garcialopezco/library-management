import type { SearchField } from "../../api/books";
import { SearchIcon } from "./icons";

interface SearchBarProps {
  query: string;
  field: SearchField;
  onQueryChange: (value: string) => void;
  onFieldChange: (field: SearchField) => void;
}

export function SearchBar({
  query,
  field,
  onQueryChange,
  onFieldChange,
}: SearchBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div className="group relative flex-1">
        <SearchIcon className="pointer-events-none absolute inset-y-0 left-4 my-auto h-5 w-5 text-on-surface/50 transition-colors group-focus-within:text-primary" />
        <label htmlFor="books-search" className="sr-only">
          Search the catalog
        </label>
        <input
          id="books-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={
            field === "title"
              ? "Search by title..."
              : "Search by author name..."
          }
          className="w-full rounded-md border-0 bg-surface-container-low py-3 pl-12 pr-4 font-sans text-base text-on-surface placeholder:text-on-surface/40 focus:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>
      <div>
        <label htmlFor="books-search-field" className="sr-only">
          Search field
        </label>
        <select
          id="books-search-field"
          value={field}
          onChange={(event) => onFieldChange(event.target.value as SearchField)}
          className="h-full w-full rounded-md border-0 bg-surface-container-low px-4 py-3 font-sans text-sm font-medium text-on-surface focus:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary/30 sm:w-44"
        >
          <option value="title">Search by title</option>
          <option value="author">Search by author</option>
        </select>
      </div>
    </div>
  );
}
