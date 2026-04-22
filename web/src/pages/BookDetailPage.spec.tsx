import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import { server } from "../mocks/server";
import { testBooks, testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signIn(user = testUser) {
  useAuthStore.setState({ token: "test-token", user });
}

describe("BookDetailPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects to login when unauthenticated", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("renders the book details with title, author, ISBN and counts", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/by andy hunt/i)).toBeInTheDocument();
    expect(screen.getByText(/ref: 9780135957059/i)).toBeInTheDocument();
    expect(screen.getByText(/2 of 3 available/i)).toBeInTheDocument();
  });

  it("shows a not-found message for an unknown book", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/999"] });

    expect(
      await screen.findByText(/we could not find that book/i),
    ).toBeInTheDocument();
  });

  it("disables the borrow button and explains when a book is unavailable", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/2"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /a brief history of time/i,
    });

    const borrow = screen.getByRole("button", { name: /^borrow$/i });
    expect(borrow).toBeDisabled();
    expect(screen.getByText(/all copies are on loan/i)).toBeInTheDocument();
  });

  it("confirms the borrow with a due date on success", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await user.click(borrow);

    expect(
      await screen.findByText(/borrowed\. due may 5/i),
    ).toBeInTheDocument();
  });

  it("surfaces the API error message on a 422 response", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json(
          { errors: ["You already borrowed this book"] },
          { status: 422 },
        ),
      ),
    );
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await user.click(borrow);

    expect(
      await screen.findByText(/you already borrowed this book/i),
    ).toBeInTheDocument();
  });

  it("blocks borrowing when the member already has an active borrowing for the book", async () => {
    const alreadyBorrowed = testBooks[0];
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({
          data: [
            {
              id: 10,
              user: {
                id: testUser.id,
                name: testUser.name,
                email_address: testUser.email_address,
              },
              book_id: alreadyBorrowed.id,
              borrowed_at: "2026-04-10T12:00:00Z",
              due_date: "2026-04-24T12:00:00Z",
              returned_at: null,
              overdue: false,
              status: "active",
              book: alreadyBorrowed,
              created_at: "2026-04-10T12:00:00Z",
            },
          ],
          meta: { page: 1, per_page: 20, total: 1 },
        }),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, {
      initialEntries: [`/books/${alreadyBorrowed.id}`],
    });

    await screen.findByRole("heading", {
      level: 1,
      name: /the pragmatic programmer/i,
    });

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await waitFor(() => expect(borrow).toBeDisabled());
    expect(
      screen.getByText(/you already have this book borrowed/i),
    ).toBeInTheDocument();
  });

  it("hides the borrow button for librarians", async () => {
    signIn({ ...testUser, role: "librarian" });
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /the pragmatic programmer/i,
    });

    expect(
      screen.queryByRole("button", { name: /^borrow$/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/librarians do not borrow/i)).toBeInTheDocument();
  });

  it("signs the user out on a 401 from the book endpoint", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/books/:id`, () =>
        HttpResponse.json({ errors: ["Session expired"] }, { status: 401 }),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    await waitFor(() => {
      expect(useAuthStore.getState().token).toBeNull();
    });
  });
});
