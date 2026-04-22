import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import type { Borrowing } from "../../api/borrowings";
import { AppRoutes } from "../../App";
import { server } from "../../mocks/server";
import { testBooks, testUser } from "../../mocks/handlers";
import { useAuthStore } from "../../store/authStore";
import { renderWithProviders } from "../../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signInAsLibrarian() {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, id: 42, role: "librarian", name: "Rita Librarian" },
  });
}

function signInAsMember() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

function activeBorrowing(overrides: Partial<Borrowing> = {}): Borrowing {
  return {
    id: 901,
    user: {
      id: 17,
      name: "Amelie Dubois",
      email_address: "amelie@example.com",
    },
    book_id: testBooks[0].id,
    borrowed_at: "2026-04-08T12:00:00Z",
    due_date: "2026-04-22T12:00:00Z",
    returned_at: null,
    overdue: false,
    status: "active",
    book: testBooks[0],
    created_at: "2026-04-08T12:00:00Z",
    ...overrides,
  };
}

describe("Active borrowings panel on BookDetailPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("is hidden for members", async () => {
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /the pragmatic programmer/i,
    });

    expect(
      screen.queryByRole("heading", { name: /active borrowings/i }),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when no one has the book out", async () => {
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    expect(
      await screen.findByText(/no one has this book out right now/i),
    ).toBeInTheDocument();
  });

  it("lists borrowers with their due status and marks a return on click", async () => {
    const firstBorrowing = activeBorrowing({
      id: 901,
      user: {
        id: 17,
        name: "Amelie Dubois",
        email_address: "amelie@example.com",
      },
    });
    const secondBorrowing = activeBorrowing({
      id: 902,
      user: {
        id: 18,
        name: "Tomás Ibarra",
        email_address: "tomas@example.com",
      },
      overdue: true,
    });

    let listCalls = 0;
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, ({ request }) => {
        const url = new URL(request.url);
        expect(url.searchParams.get("status")).toBe("active");
        expect(url.searchParams.get("book_id")).toBe("1");
        listCalls += 1;
        const items =
          listCalls === 1
            ? [firstBorrowing, secondBorrowing]
            : [secondBorrowing];
        return HttpResponse.json({
          data: items,
          meta: { page: 1, per_page: 20, total: items.length },
        });
      }),
      http.post(
        `${API_URL}/api/v1/borrowings/:borrowingId/returns`,
        ({ params }) =>
          HttpResponse.json({
            ...firstBorrowing,
            id: Number(params.borrowingId),
            returned_at: "2026-04-22T15:00:00Z",
            status: "returned",
          }),
      ),
    );

    signInAsLibrarian();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    const ameliesRow = (await screen.findByText("Amelie Dubois")).closest("li");
    expect(ameliesRow).not.toBeNull();
    const markReturned = within(ameliesRow!).getByRole("button", {
      name: /mark returned/i,
    });

    expect(screen.getByText("Tomás Ibarra")).toBeInTheDocument();
    expect(screen.getByText(/overdue/i)).toBeInTheDocument();

    await user.click(markReturned);

    await waitFor(() =>
      expect(screen.queryByText("Amelie Dubois")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Tomás Ibarra")).toBeInTheDocument();
  });

  it("surfaces the error when the return call fails", async () => {
    const borrowing = activeBorrowing();
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({
          data: [borrowing],
          meta: { page: 1, per_page: 20, total: 1 },
        }),
      ),
      http.post(`${API_URL}/api/v1/borrowings/:borrowingId/returns`, () =>
        HttpResponse.json(
          { errors: ["Borrowing already returned"] },
          { status: 422 },
        ),
      ),
    );

    signInAsLibrarian();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    const markReturned = await screen.findByRole("button", {
      name: /mark returned/i,
    });
    await user.click(markReturned);

    expect(
      await screen.findByText(/borrowing already returned/i),
    ).toBeInTheDocument();
  });
});
