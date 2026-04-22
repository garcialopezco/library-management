import { http, HttpResponse, type HttpHandler } from "msw";
import type { Book } from "../api/books";
import type { User } from "../store/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const testUser: User = {
  id: 1,
  email_address: "member@example.com",
  name: "Ada Lovelace",
  role: "member",
  created_at: "2026-04-21T12:00:00Z",
};

export const testBooks: Book[] = [
  {
    id: 1,
    title: "The Pragmatic Programmer",
    author: "Andy Hunt",
    genre: "Non-fiction",
    isbn: "9780135957059",
    total_copies: 3,
    available_copies: 2,
    created_at: "2026-04-01T10:00:00Z",
    updated_at: "2026-04-10T10:00:00Z",
  },
  {
    id: 2,
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    genre: "Non-fiction",
    isbn: "9780553380163",
    total_copies: 2,
    available_copies: 0,
    created_at: "2026-03-20T10:00:00Z",
    updated_at: "2026-04-10T10:00:00Z",
  },
  {
    id: 3,
    title: "Dune",
    author: "Frank Herbert",
    genre: "Science Fiction",
    isbn: "9780441172719",
    total_copies: 4,
    available_copies: 4,
    created_at: "2026-03-15T10:00:00Z",
    updated_at: "2026-04-10T10:00:00Z",
  },
];

export const handlers: HttpHandler[] = [
  http.post(`${API_URL}/api/v1/sessions`, () =>
    HttpResponse.json({ token: "test-token", user: testUser }, { status: 201 }),
  ),
  http.post(`${API_URL}/api/v1/users`, () =>
    HttpResponse.json({ token: "test-token", user: testUser }, { status: 201 }),
  ),
  http.get(`${API_URL}/api/v1/books`, ({ request }) => {
    const url = new URL(request.url);
    const title = url.searchParams.get("title")?.toLowerCase();
    const author = url.searchParams.get("author")?.toLowerCase();
    const genre = url.searchParams.get("genre");

    const filtered = testBooks.filter((book) => {
      if (title && !book.title.toLowerCase().includes(title)) return false;
      if (author && !book.author.toLowerCase().includes(author)) return false;
      if (genre && book.genre !== genre) return false;
      return true;
    });

    return HttpResponse.json({
      data: filtered,
      meta: { page: 1, per_page: 20, total: filtered.length },
    });
  }),
];
