import { screen } from "@testing-library/react";
import { beforeEach, describe, it, expect } from "vitest";
import { AppRoutes } from "./App";
import { useAuthStore } from "./store/authStore";
import { renderWithProviders } from "./test/renderWithProviders";

describe("router guard", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("redirects to login when the user has no token", async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByRole("button", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("renders the protected page when the user has a token", async () => {
    useAuthStore.setState({
      token: "fake-token",
      user: {
        id: 1,
        name: "Member User",
        email_address: "member@library.org",
        role: "member",
        created_at: "2026-04-21T12:00:00Z",
      },
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ["/books"] });

    expect(
      await screen.findByRole("heading", { name: /the collection/i }),
    ).toBeInTheDocument();
  });
});
