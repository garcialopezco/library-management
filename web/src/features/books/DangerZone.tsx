import { useEffect, useRef, useState } from "react";
import type { Book } from "../../api/books";
import { ApiError } from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import { useDeleteBook } from "./useDeleteBook";

interface DangerZoneProps {
  book: Book;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Only librarians can remove books from the catalog.";
    }
    if (
      error.data &&
      typeof error.data === "object" &&
      "errors" in error.data &&
      Array.isArray((error.data as { errors: unknown }).errors)
    ) {
      const errors = (error.data as { errors: string[] }).errors;
      return errors[0] ?? "Could not remove this book. Try again.";
    }
  }
  return "Could not remove this book. Check your connection and try again.";
}

export function DangerZone({ book }: DangerZoneProps) {
  const isLibrarian = useAuthStore((state) => state.user?.role) === "librarian";
  const mutation = useDeleteBook(book.id);
  const [confirming, setConfirming] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const hasInteracted = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
      hasInteracted.current = true;
    } else if (hasInteracted.current) {
      triggerRef.current?.focus();
    }
  }, [confirming]);

  const hasActiveBorrowings = book.available_copies < book.total_copies;

  if (!isLibrarian) return null;
  if (hasActiveBorrowings) return null;

  const handleConfirm = () => mutation.mutate();
  const handleCancel = () => setConfirming(false);

  return (
    <section
      aria-labelledby="danger-zone-heading"
      className="space-y-4 border-t border-surface-container-highest pt-6"
    >
      <h2
        id="danger-zone-heading"
        className="font-sans text-xs font-bold uppercase tracking-widest text-error"
      >
        Danger zone
      </h2>

      {confirming ? (
        <div
          role="group"
          aria-labelledby="danger-zone-warning"
          className="space-y-4"
        >
          <p id="danger-zone-warning" className="font-sans text-sm text-error">
            This removes the book from the catalog. Active borrowings stay in
            the history.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleCancel}
              disabled={mutation.isPending}
              className="inline-flex items-center justify-center rounded-md border border-primary/30 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wide text-primary transition-colors hover:bg-primary/5 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              ref={confirmRef}
              type="button"
              onClick={handleConfirm}
              disabled={mutation.isPending}
              className="inline-flex items-center justify-center rounded-md bg-error px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wide text-surface transition-colors hover:bg-error/90 disabled:opacity-60"
            >
              {mutation.isPending ? "Removing..." : "Yes, remove"}
            </button>
          </div>
          {mutation.isError ? (
            <p role="alert" className="font-sans text-sm text-error">
              {errorMessage(mutation.error)}
            </p>
          ) : null}
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex items-center justify-center rounded-md border border-error/40 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wide text-error transition-colors hover:bg-error/5"
        >
          Remove from catalog
        </button>
      )}
    </section>
  );
}
