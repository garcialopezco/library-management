import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import { server } from "../mocks/server";
import { testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signIn(role: "member" | "librarian" = "librarian") {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, role },
  });
}

describe("BookFormPage (create)", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects to login when unauthenticated", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/new"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("redirects members to the catalog", async () => {
    signIn("member");
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/new"] });

    expect(
      await screen.findByRole("heading", { level: 1, name: /the collection/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /add a new book/i }),
    ).not.toBeInTheDocument();
  });

  it("blocks submit on invalid input and surfaces field errors", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/new"] });

    await screen.findByRole("heading", { level: 1, name: /add a new book/i });

    await user.click(screen.getByRole("button", { name: /add to catalog/i }));

    expect(await screen.findByText(/title is required/i)).toBeInTheDocument();
    expect(screen.getByText(/author is required/i)).toBeInTheDocument();
    expect(screen.getByText(/pick a genre/i)).toBeInTheDocument();
    expect(
      screen.getByText(/isbn must be 10 or 13 letters or digits/i),
    ).toBeInTheDocument();
  });

  it("creates a book and navigates to its detail page", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/new"] });

    await screen.findByRole("heading", { level: 1, name: /add a new book/i });

    await user.type(screen.getByLabelText(/title/i), "Moby Dick");
    await user.type(screen.getByLabelText(/author/i), "Herman Melville");
    await user.selectOptions(screen.getByLabelText(/genre/i), "Fiction");
    await user.clear(screen.getByLabelText(/copies/i));
    await user.type(screen.getByLabelText(/copies/i), "4");
    await user.type(screen.getByLabelText(/isbn/i), "9780142437247");

    await user.click(screen.getByRole("button", { name: /add to catalog/i }));

    expect(
      await screen.findByRole("heading", { level: 1, name: /moby dick/i }),
    ).toBeInTheDocument();
  });

  it("surfaces a 422 server error envelope", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/books`, () =>
        HttpResponse.json({ errors: ["ISBN already exists"] }, { status: 422 }),
      ),
    );
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/new"] });

    await screen.findByRole("heading", { level: 1, name: /add a new book/i });

    await user.type(screen.getByLabelText(/title/i), "Moby Dick");
    await user.type(screen.getByLabelText(/author/i), "Herman Melville");
    await user.selectOptions(screen.getByLabelText(/genre/i), "Fiction");
    await user.type(screen.getByLabelText(/isbn/i), "9780142437247");

    await user.click(screen.getByRole("button", { name: /add to catalog/i }));

    expect(await screen.findByText(/isbn already exists/i)).toBeInTheDocument();
  });
});

describe("BookFormPage (edit)", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("loads the book into the form", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1/edit"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /edit the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/title/i)).toHaveValue(
      "The Pragmatic Programmer",
    );
    expect(screen.getByLabelText(/author/i)).toHaveValue("Andy Hunt");
    expect(screen.getByLabelText(/isbn/i)).toHaveValue("9780135957059");
  });

  it("shows a not-found message for an unknown book", async () => {
    signIn();
    renderWithProviders(<AppRoutes />, {
      initialEntries: ["/books/999/edit"],
    });

    expect(
      await screen.findByText(/we could not find that book/i),
    ).toBeInTheDocument();
  });

  it("saves updates and navigates back to the detail page", async () => {
    signIn();
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1/edit"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /edit the pragmatic programmer/i,
    });

    await user.clear(screen.getByLabelText(/copies/i));
    await user.type(screen.getByLabelText(/copies/i), "5");

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
  });

  it("signs the user out on a 401 from the book endpoint", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/books/:id`, () =>
        HttpResponse.json({ errors: ["Session expired"] }, { status: 401 }),
      ),
    );
    signIn();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1/edit"] });

    await waitFor(() => {
      expect(useAuthStore.getState().token).toBeNull();
    });
  });
});
