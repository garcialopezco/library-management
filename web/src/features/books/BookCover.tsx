import type { Book } from "../../api/books";
import { BookCoverArt } from "./BookCoverArt";
import { BookIcon } from "./icons";

interface BookCoverProps {
  book: Book;
}

export function BookCover({ book }: BookCoverProps) {
  const available = book.available_copies > 0;

  return (
    <div className="relative" aria-hidden="true">
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-surface-container-high to-surface-container-highest shadow-[0_20px_50px_rgba(0,45,32,0.1)]">
        <BookIcon className="h-24 w-24 text-primary/20" />
        <BookCoverArt isbn={book.isbn} size="L" />
      </div>
      <span className="absolute right-4 top-4 rounded-sm bg-surface/90 px-2 py-1 font-sans text-[10px] font-bold uppercase tracking-widest text-secondary shadow-sm">
        Ref: {book.isbn}
      </span>
      {!available ? (
        <span className="absolute left-4 top-4 bg-secondary/90 px-2 py-1 font-sans text-[10px] font-bold uppercase tracking-widest text-surface">
          On loan
        </span>
      ) : null}
    </div>
  );
}
