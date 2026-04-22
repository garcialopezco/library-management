import { useState } from "react";

type Size = "S" | "M" | "L";

interface BookCoverArtProps {
  isbn: string;
  size: Size;
}

export function BookCoverArt({ isbn, size }: BookCoverArtProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );

  if (status === "failed") return null;

  return (
    <img
      src={`https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg?default=false`}
      alt=""
      loading="lazy"
      onLoad={() => setStatus("loaded")}
      onError={() => setStatus("failed")}
      className={`absolute inset-0 h-full w-full rounded-md object-cover transition-opacity duration-500 ease-out ${
        status === "loaded" ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
