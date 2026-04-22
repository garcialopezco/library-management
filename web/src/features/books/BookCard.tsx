import { Link } from "react-router";
import type { Book } from "../../api/books";
import { BookCoverArt } from "./BookCoverArt";
import { BookIcon } from "./icons";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const available = book.available_copies > 0;

  return (
    <article className="group flex flex-col">
      <Link
        to={`/books/${book.id}`}
        className="flex flex-col rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <div
          className="relative mb-5 flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-surface-container-high to-surface-container-highest shadow-[0_10px_30px_rgba(0,45,32,0.06)] transition group-hover:shadow-[0_14px_36px_rgba(0,45,32,0.1)]"
          aria-hidden="true"
        >
          <BookIcon className="h-16 w-16 text-primary/20" />
          <BookCoverArt isbn={book.isbn} size="M" />
          {!available ? (
            <span className="absolute left-3 top-3 bg-secondary/90 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-widest text-surface">
              On loan
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <span className="mb-1 font-sans text-xs uppercase tracking-widest text-secondary">
            {book.genre}
          </span>
          <h3 className="font-display text-xl leading-snug text-primary underline-offset-4 group-hover:underline">
            {book.title}
          </h3>
          <p className="font-sans text-sm text-on-surface/70">{book.author}</p>
          <p className="mt-2 font-sans text-xs text-on-surface/60">
            {available
              ? `${book.available_copies} of ${book.total_copies} available`
              : "All copies on loan"}
          </p>
        </div>
      </Link>
    </article>
  );
}
