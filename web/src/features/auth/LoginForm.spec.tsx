import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, it, expect } from "vitest";
import { AppRoutes } from "../../App";
import { server } from "../../mocks/server";
import { useAuthStore } from "../../store/authStore";
import { renderWithProviders } from "../../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

describe("LoginForm", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("signs the user in and redirects to the catalog", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });

    await user.type(screen.getByLabelText(/email/i), "member@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByRole("heading", { name: /the collection/i }),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBe("test-token");
    expect(useAuthStore.getState().user?.email_address).toBe(
      "member@example.com",
    );
  });

  it("shows a generic message on invalid credentials", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/sessions`, () =>
        HttpResponse.json(
          { errors: ["Invalid email or password"] },
          { status: 401 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });

    await user.type(screen.getByLabelText(/email/i), "nobody@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrongpass1");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/invalid email or password/i),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("shows a connection message when the API is unreachable", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/sessions`, () => HttpResponse.error()),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });

    await user.type(screen.getByLabelText(/email/i), "member@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/could not reach the library/i),
    ).toBeInTheDocument();
  });

  it("blocks submission when the password is too short", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });

    await user.type(screen.getByLabelText(/email/i), "member@example.com");
    await user.type(screen.getByLabelText(/password/i), "short");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/at least 8 characters/i),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("blocks submission when the email is malformed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });

    await user.type(screen.getByLabelText(/email/i), "not-an-email");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
