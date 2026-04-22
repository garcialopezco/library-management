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

function borrowing(overrides: Partial<Borrowing> = {}): Borrowing {
  return {
    id: 701,
    user: {
      id: testUser.id,
      name: testUser.name,
      email_address: testUser.email_address,
    },
    book_id: testBooks[0].id,
    borrowed_at: "2026-04-08T12:00:00Z",
    due_date: "2026-04-24T12:00:00Z",
    returned_at: null,
    overdue: false,
    status: "active",
    book: testBooks[0],
    created_at: "2026-04-08T12:00:00Z",
    ...overrides,
  };
}

describe("MyBorrowingsPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("renders the page header and filter tabs for a member", async () => {
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", { level: 1, name: /my borrowings/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tablist", { name: /filter borrowings/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /^all$/i, selected: true }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /^active$/i, selected: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /^returned$/i, selected: false }),
    ).toBeInTheDocument();
  });

  it("exposes a nav link to My borrowings for members", async () => {
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    const navLink = await screen.findByRole("link", {
      name: /^my borrowings$/i,
    });
    expect(navLink).toHaveAttribute("href", "/my-borrowings");
  });

  it("redirects librarians to the dashboard", async () => {
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /good to see you, rita/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: /my borrowings/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /^my borrowings$/i }),
    ).not.toBeInTheDocument();
  });

  it("redirects guests to the login page", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("shows a loading placeholder while the borrowings query is pending", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 120));
        return HttpResponse.json({
          data: [],
          meta: { page: 1, per_page: 20, total: 0 },
        });
      }),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByText(/loading your history/i),
    ).toBeInTheDocument();
  });

  it("signs the user out when the borrowings request returns 401", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({ errors: ["Session expired"] }, { status: 401 }),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    await waitFor(() => {
      expect(useAuthStore.getState().token).toBeNull();
    });
  });

  it("shows a friendly error when the request fails", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json(
          { errors: ["Internal server error"] },
          { status: 500 },
        ),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByText(/could not load your history/i),
    ).toBeInTheDocument();
  });

  it("shows a per-tab empty state when the member has no borrowings", async () => {
    signInAsMember();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByText(/you haven't borrowed anything yet/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^active$/i }));
    expect(
      await screen.findByText(/no active loans right now/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^returned$/i }));
    expect(await screen.findByText(/no returns yet/i)).toBeInTheDocument();
  });

  it("lists active and returned borrowings side by side on the All tab", async () => {
    const activeItem = borrowing({
      id: 711,
      book_id: testBooks[0].id,
      book: testBooks[0],
      status: "active",
      overdue: true,
      due_date: "2026-04-10T12:00:00Z",
    });
    const returnedItem = borrowing({
      id: 712,
      book_id: testBooks[2].id,
      book: testBooks[2],
      status: "returned",
      returned_at: "2026-04-20T12:00:00Z",
    });

    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, () =>
        HttpResponse.json({
          data: [activeItem, returnedItem],
          meta: { page: 1, per_page: 20, total: 2 },
        }),
      ),
    );
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", {
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^overdue$/i)).toBeInTheDocument();
    expect(screen.getByText(/returned · apr 20/i)).toBeInTheDocument();
  });

  it("filters the list when a tab is selected by sending the status query param", async () => {
    const activeItem = borrowing({
      id: 721,
      book_id: testBooks[0].id,
      book: testBooks[0],
      status: "active",
      due_date: "2026-04-24T12:00:00Z",
    });
    const returnedItem = borrowing({
      id: 722,
      book_id: testBooks[2].id,
      book: testBooks[2],
      status: "returned",
      returned_at: "2026-04-20T12:00:00Z",
    });
    const seenStatuses: Array<string | null> = [];

    server.use(
      http.get(`${API_URL}/api/v1/borrowings`, ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        seenStatuses.push(status);
        const items =
          status === "active"
            ? [activeItem]
            : status === "returned"
              ? [returnedItem]
              : [activeItem, returnedItem];
        return HttpResponse.json({
          data: items,
          meta: { page: 1, per_page: 20, total: items.length },
        });
      }),
    );

    signInAsMember();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", {
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^returned$/i }));

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: /the pragmatic programmer/i }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();

    expect(seenStatuses).toEqual([null, "returned"]);
  });
});
