export const GENRES = [
  "Fiction",
  "Non-fiction",
  "Science Fiction",
  "Biography",
  "History",
  "Children's",
] as const;

export type Genre = (typeof GENRES)[number];
