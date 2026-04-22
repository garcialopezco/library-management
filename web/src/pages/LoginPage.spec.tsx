import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import LoginPage from "./LoginPage";
import { renderWithProviders } from "../test/renderWithProviders";

describe("LoginPage", () => {
  it("renders exactly one h1 for the page brand", () => {
    renderWithProviders(<LoginPage />);

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/the archivist/i);
  });

  it("shows the login form by default", () => {
    renderWithProviders(<LoginPage />);

    expect(
      screen.getByRole("tab", { name: /log in/i, selected: true }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in/i }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
  });

  it("switches to the register form when the tab is selected", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByRole("tab", { name: /register/i }));

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /create account/i }),
    ).toBeInTheDocument();
  });
});
