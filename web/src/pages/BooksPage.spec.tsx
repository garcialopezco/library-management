import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, it, expect } from "vitest";
import { AppRoutes } from "../App";
import { server } from "../mocks/server";
import { testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signIn() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

describe("BooksPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects to login when unauthenticated", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("renders the catalog with title, author, and genre", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByRole("heading", { level: 1, name: /the collection/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/andy hunt/i)).toBeInTheDocument();
    expect(screen.getAllByText("Non-fiction").length).toBeGreaterThan(0);
  });

  it("marks a book with no available copies as on loan", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    const card = (
      await screen.findByRole("heading", {
        name: /a brief history of time/i,
      })
    ).closest("article");
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByText(/^on loan$/i),
    ).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByText(/all copies on loan/i),
    ).toBeInTheDocument();
  });

  it("filters books when typing in the search box", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    await screen.findByRole("heading", { name: /the pragmatic programmer/i });

    await user.type(screen.getByLabelText(/search the catalog/i), "dune");

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /the pragmatic programmer/i }),
      ).not.toBeInTheDocument();
    });
    expect(
      await screen.findByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
  });

  it("filters books by author when the search field is set to author", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    await screen.findByRole("heading", { name: /the pragmatic programmer/i });

    await user.selectOptions(screen.getByLabelText(/search field/i), "author");
    await user.type(screen.getByLabelText(/search the catalog/i), "herbert");

    expect(
      await screen.findByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /the pragmatic programmer/i }),
    ).not.toBeInTheDocument();
  });

  it("filters books by genre when a chip is selected", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    await screen.findByRole("heading", { name: /the pragmatic programmer/i });

    await user.click(
      screen.getByRole("button", { name: /^science fiction$/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /^dune$/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /the pragmatic programmer/i }),
    ).not.toBeInTheDocument();
  });

  it("shows a constructive empty message when no books match the filters", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    await screen.findByRole("heading", { name: /the pragmatic programmer/i });

    await user.type(
      screen.getByLabelText(/search the catalog/i),
      "nothing-like-that",
    );

    expect(
      await screen.findByText(/no books match those filters/i),
    ).toBeInTheDocument();
  });

  it("shows an error message when the catalog request fails", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/books`, () =>
        HttpResponse.json(
          { errors: ["Internal server error"] },
          { status: 500 },
        ),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByText(/could not load the catalog/i),
    ).toBeInTheDocument();
  });

  it("signs the user out and redirects to login on a 401", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/books`, () =>
        HttpResponse.json({ errors: ["Session expired"] }, { status: 401 }),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    await waitFor(() => {
      expect(useAuthStore.getState().token).toBeNull();
    });
  });

  it("shows an empty message when the catalog has no books at all", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/books`, () =>
        HttpResponse.json({
          data: [],
          meta: { page: 1, per_page: 20, total: 0 },
        }),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByText(/the catalog is empty/i),
    ).toBeInTheDocument();
  });
});
