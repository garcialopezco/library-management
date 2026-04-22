import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, it, expect } from "vitest";
import { AppRoutes } from "../../App";
import { server } from "../../mocks/server";
import { useAuthStore } from "../../store/authStore";
import { renderWithProviders } from "../../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

async function openRegisterTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("tab", { name: /register/i }));
}

describe("RegisterForm", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("creates a member account and redirects to the catalog", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });
    await openRegisterTab(user);

    await user.type(screen.getByLabelText(/name/i), "Ada Lovelace");
    await user.type(screen.getByLabelText(/email/i), "ada@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByRole("heading", { name: /the collection/i }),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBe("test-token");
  });

  it("surfaces the server error when the email is already taken", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/users`, () =>
        HttpResponse.json(
          { errors: ["Email address has already been taken"] },
          { status: 422 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });
    await openRegisterTab(user);

    await user.type(screen.getByLabelText(/name/i), "Ada Lovelace");
    await user.type(screen.getByLabelText(/email/i), "ada@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByText(/has already been taken/i),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("blocks submission when the name is missing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/login"] });
    await openRegisterTab(user);

    await user.type(screen.getByLabelText(/email/i), "ada@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
