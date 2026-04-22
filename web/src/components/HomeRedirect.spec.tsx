import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import { testUser } from "../mocks/handlers";
import { useAuthStore } from "../store/authStore";
import { renderWithProviders } from "../test/renderWithProviders";

describe("HomeRedirect", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects unauthenticated users to /login", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/"] });

    expect(
      await screen.findByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("redirects members to the catalog", async () => {
    useAuthStore.setState({ token: "test-token", user: testUser });

    renderWithProviders(<AppRoutes />, { initialEntries: ["/"] });

    expect(
      await screen.findByRole("heading", { level: 1, name: /the collection/i }),
    ).toBeInTheDocument();
  });

  it("redirects librarians to the dashboard", async () => {
    useAuthStore.setState({
      token: "test-token",
      user: { ...testUser, role: "librarian", name: "Rita Librarian" },
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ["/"] });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /good to see you, rita/i,
      }),
    ).toBeInTheDocument();
  });
});
