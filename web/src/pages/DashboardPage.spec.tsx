import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import type { Borrowing } from "../api/borrowings";
import { server } from "../mocks/server";
import { testBooks, testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signInAsMember() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

function signInAsLibrarian() {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, id: 42, role: "librarian", name: "Rita Librarian" },
  });
}

function activeBorrowing(overrides: Partial<Borrowing> = {}): Borrowing {
  return {
    id: 501,
    user: {
      id: testUser.id,
      name: testUser.name,
      email_address: testUser.email_address,
    },
    book_id: testBooks[0].id,
    borrowed_at: "2026-04-10T12:00:00Z",
    due_date: "2026-04-24T12:00:00Z",
    returned_at: null,
    overdue: false,
    status: "active",
    book: testBooks[0],
    created_at: "2026-04-10T12:00:00Z",
    ...overrides,
  };
}

describe("DashboardPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects to login when unauthenticated", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("greets the librarian and shows library stats with the overdue members list", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/dashboard/librarian`, () =>
        HttpResponse.json({
          total_books: 30,
          total_borrowed: 12,
          due_today: 4,
          members_with_overdue: [
            {
              id: 7,
              name: "Amelie Dubois",
              email_address: "member03@demo.com",
              overdue_count: 2,
            },
            {
              id: 11,
              name: "Tomás Ibarra",
              email_address: "member07@demo.com",
              overdue_count: 1,
            },
          ],
        }),
      ),
    );
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /good to see you, rita/i,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("30")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText(/amelie dubois/i)).toBeInTheDocument();
    expect(screen.getByText(/tomás ibarra/i)).toBeInTheDocument();
    expect(screen.getByText(/2 books/i)).toBeInTheDocument();
    expect(screen.getByText(/1 book$/i)).toBeInTheDocument();
  });

  it("shows a calm empty state when no members have overdue books", async () => {
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByText(/no members have overdue books/i),
    ).toBeInTheDocument();
  });

  it("shows an error message when the librarian dashboard request fails", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/dashboard/librarian`, () =>
        HttpResponse.json(
          { errors: ["Internal server error"] },
          { status: 500 },
        ),
      ),
    );
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByText(/could not load the library overview/i),
    ).toBeInTheDocument();
  });

  it("greets the member by first name with their active loan count", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        if (status === "active") {
          return HttpResponse.json({
            data: [
              activeBorrowing(),
              activeBorrowing({
                id: 502,
                book_id: testBooks[2].id,
                book: testBooks[2],
                due_date: "2026-04-22T12:00:00Z",
              }),
            ],
            meta: { page: 1, per_page: 20, total: 2 },
          });
        }
        return HttpResponse.json({
          data: [],
          meta: { page: 1, per_page: 20, total: 0 },
        });
      }),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /welcome back, ada/i,
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/you have 2 books out on loan/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
  });

  it("flags overdue loans with a visible badge", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({
          data: [
            activeBorrowing({
              overdue: true,
              due_date: "2026-04-15T12:00:00Z",
            }),
          ],
          meta: { page: 1, per_page: 20, total: 1 },
        }),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(await screen.findByText(/^overdue$/i)).toBeInTheDocument();
  });

  it("shows a constructive empty state when there are no active loans", async () => {
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByText(
        /you have no active loans right now\. browse the catalog/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no active loans right now\. head to the catalog/i),
    ).toBeInTheDocument();
  });

  it("shows an error message when the borrowings request fails", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json(
          { errors: ["Internal server error"] },
          { status: 500 },
        ),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      await screen.findByText(/could not load your reading room/i),
    ).toBeInTheDocument();
  });

  it("signs the user out when the borrowings request returns 401", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({ errors: ["Session expired"] }, { status: 401 }),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    await waitFor(() => {
      expect(useAuthStore.getState().token).toBeNull();
    });
  });

  it("defaults to the Active tab and can switch to Returned", async () => {
    const active = activeBorrowing({
      id: 601,
      book_id: testBooks[0].id,
      book: testBooks[0],
    });
    const returned = activeBorrowing({
      id: 602,
      book_id: testBooks[2].id,
      book: testBooks[2],
      status: "returned",
      returned_at: "2026-04-20T12:00:00Z",
    });

    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        const items =
          status === "active"
            ? [active]
            : status === "returned"
              ? [returned]
              : [active, returned];
        return HttpResponse.json({
          data: items,
          meta: { page: 1, per_page: 20, total: items.length },
        });
      }),
    );
    signInAsMember();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/dashboard"] });

    expect(
      screen.getByRole("tablist", { name: /filter borrowings/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("tab", { name: /^active$/i, selected: true }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^dune$/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^returned$/i }));

    expect(
      await screen.findByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: /the pragmatic programmer/i }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/returned · apr 20/i)).toBeInTheDocument();
  });
});
