import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import { testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

function signInAsMember() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

function signInAsLibrarian() {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, id: 42, role: "librarian", name: "Rita Librarian" },
  });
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
  });

  it("redirects guests to the login page", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/my-borrowings"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });
});
