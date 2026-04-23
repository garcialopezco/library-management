import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import type { Book } from "../../api/books";
import { server } from "../../mocks/server";
import { testBooks, testUser } from "../../mocks/handlers";
import { useAuthStore } from "../../store/authStore";
import { formatShortDate } from "../../lib/date";
import { BorrowPanel } from "./BorrowPanel";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function renderBorrowPanel(book: Book, pathname = "/books/1") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[pathname]}>
        <Routes>
          <Route path="/books/:id" element={<BorrowPanel book={book} />} />
          <Route
            path="/dashboard"
            element={<div data-testid="dashboard-landed">dashboard</div>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function signInAsMember() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

function signInAsLibrarian() {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, role: "librarian", name: "Rita Librarian" },
  });
}

const availableBook: Book = testBooks[0];
const unavailableBook: Book = testBooks[1];

describe("BorrowPanel", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("tells librarians they cannot borrow and hides the button", () => {
    signInAsLibrarian();
    renderBorrowPanel(availableBook);

    expect(screen.getByText(/librarians do not borrow/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^borrow$/i }),
    ).not.toBeInTheDocument();
  });

  it("enables the borrow button for an available book and confirms on success", async () => {
    signInAsMember();
    const user = userEvent.setup();
    renderBorrowPanel(availableBook);

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await waitFor(() => expect(borrow).toBeEnabled());
    await user.click(borrow);

    const dueDate = formatShortDate("2026-05-05T12:00:00Z");
    expect(
      await screen.findByText(new RegExp(`borrowed\\. due ${dueDate}`, "i")),
    ).toBeInTheDocument();
  });

  it("disables the button and describes it when no copies are available", async () => {
    signInAsMember();
    renderBorrowPanel(unavailableBook, "/books/2");

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await waitFor(() => expect(borrow).toBeDisabled());

    const availabilityText = screen.getByText(/all copies are on loan/i);
    expect(availabilityText).toHaveAttribute("id");
    expect(borrow).toHaveAttribute(
      "aria-describedby",
      availabilityText.getAttribute("id"),
    );
  });

  it("disables the button and describes it when the member already has this book", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({
          data: [
            {
              id: 77,
              user: {
                id: testUser.id,
                name: testUser.name,
                email_address: testUser.email_address,
              },
              book_id: availableBook.id,
              borrowed_at: "2026-04-10T12:00:00Z",
              due_date: "2026-04-24T12:00:00Z",
              returned_at: null,
              overdue: false,
              status: "active",
              book: availableBook,
              created_at: "2026-04-10T12:00:00Z",
            },
          ],
          meta: { page: 1, per_page: 20, total: 1 },
        }),
      ),
    );
    signInAsMember();
    renderBorrowPanel(availableBook);

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await waitFor(() => expect(borrow).toBeDisabled());

    const alreadyText = screen.getByText(
      /you already have this book borrowed/i,
    );
    expect(alreadyText).toHaveAttribute("id");
    expect(borrow).toHaveAttribute(
      "aria-describedby",
      alreadyText.getAttribute("id"),
    );
  });

  it("surfaces a 422 error message from the API", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json(
          { errors: ["You already borrowed this book"] },
          { status: 422 },
        ),
      ),
    );
    signInAsMember();
    const user = userEvent.setup();
    renderBorrowPanel(availableBook);

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await user.click(borrow);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /you already borrowed this book/i,
    );
  });

  it("shows a See your loans link after a successful borrow that lands on the dashboard", async () => {
    signInAsMember();
    const user = userEvent.setup();
    renderBorrowPanel(availableBook);

    const borrow = await screen.findByRole("button", { name: /^borrow$/i });
    await user.click(borrow);

    const cta = await screen.findByRole("link", { name: /see your loans/i });
    expect(cta).toHaveAttribute("href", "/dashboard");

    await user.click(cta);

    expect(await screen.findByTestId("dashboard-landed")).toBeInTheDocument();
  });
});
