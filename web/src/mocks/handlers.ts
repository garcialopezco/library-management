import { http, HttpResponse, type HttpHandler } from "msw";
import type { Book } from "../api/books";
import type { Borrowing } from "../api/borrowings";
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
  http.get(`${API_URL}/api/v1/books/:id`, ({ params }) => {
    const id = Number(params.id);
    const book = testBooks.find((item) => item.id === id);
    if (!book) {
      return HttpResponse.json({ errors: ["Not found"] }, { status: 404 });
    }
    return HttpResponse.json(book);
  }),
  http.post(`${API_URL}/api/v1/books`, async ({ request }) => {
    const payload = (await request.json()) as Partial<Book>;
    const created: Book = {
      id: 999,
      title: payload.title ?? "",
      author: payload.author ?? "",
      genre: payload.genre ?? "",
      isbn: payload.isbn ?? "",
      total_copies: payload.total_copies ?? 1,
      available_copies: payload.total_copies ?? 1,
      created_at: "2026-04-22T12:00:00Z",
      updated_at: "2026-04-22T12:00:00Z",
    };
    return HttpResponse.json(created, { status: 201 });
  }),
  http.delete(`${API_URL}/api/v1/books/:id`, ({ params }) => {
    const id = Number(params.id);
    const exists = testBooks.some((item) => item.id === id);
    if (!exists) {
      return HttpResponse.json({ errors: ["Not found"] }, { status: 404 });
    }
    return new HttpResponse(null, { status: 204 });
  }),
  http.patch(`${API_URL}/api/v1/books/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const existing = testBooks.find((item) => item.id === id);
    if (!existing) {
      return HttpResponse.json({ errors: ["Not found"] }, { status: 404 });
    }
    const payload = (await request.json()) as Partial<Book>;
    const updated: Book = {
      ...existing,
      ...payload,
      id: existing.id,
      updated_at: "2026-04-22T12:30:00Z",
    };
    return HttpResponse.json(updated);
  }),
  http.get(`${API_URL}/api/v1/borrowings`, () =>
    HttpResponse.json({
      data: [],
      meta: { page: 1, per_page: 20, total: 0 },
    }),
  ),
  http.post(
    `${API_URL}/api/v1/borrowings/:borrowingId/returns`,
    ({ params }) => {
      const id = Number(params.borrowingId);
      const book = testBooks[0];
      const borrowing: Borrowing = {
        id,
        user: {
          id: testUser.id,
          name: testUser.name,
          email_address: testUser.email_address,
        },
        book_id: book.id,
        borrowed_at: "2026-04-08T12:00:00Z",
        due_date: "2026-04-22T12:00:00Z",
        returned_at: "2026-04-22T15:00:00Z",
        overdue: false,
        status: "returned",
        book,
        created_at: "2026-04-08T12:00:00Z",
      };
      return HttpResponse.json(borrowing);
    },
  ),
  http.get(`${API_URL}/api/v1/dashboard/librarian`, () =>
    HttpResponse.json({
      total_books: 0,
      total_borrowed: 0,
      due_today: 0,
      members_with_overdue: [],
    }),
  ),
  http.post(`${API_URL}/api/v1/borrowings`, async ({ request }) => {
    const payload = (await request.json()) as { book_id?: number };
    const book = testBooks.find((item) => item.id === payload.book_id);
    if (!book) {
      return HttpResponse.json({ errors: ["Book not found"] }, { status: 404 });
    }
    if (book.available_copies === 0) {
      return HttpResponse.json(
        { errors: ["No copies available"] },
        { status: 422 },
      );
    }
    const borrowedAt = new Date("2026-04-21T12:00:00Z");
    const dueDate = new Date(borrowedAt);
    dueDate.setDate(dueDate.getDate() + 14);

    const borrowing: Borrowing = {
      id: 100 + book.id,
      user: {
        id: testUser.id,
        name: testUser.name,
        email_address: testUser.email_address,
      },
      book_id: book.id,
      borrowed_at: borrowedAt.toISOString(),
      due_date: dueDate.toISOString(),
      returned_at: null,
      overdue: false,
      status: "active",
      book: { ...book, available_copies: book.available_copies - 1 },
      created_at: borrowedAt.toISOString(),
    };
    return HttpResponse.json(borrowing, { status: 201 });
  }),
];
