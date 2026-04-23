import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../App";
import { server } from "../../mocks/server";
import { testBooks, testUser } from "../../mocks/handlers";
import { useAuthStore } from "../../store/authStore";
import { renderWithProviders } from "../../test/renderWithProviders";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function signInAsLibrarian() {
  useAuthStore.setState({
    token: "test-token",
    user: { ...testUser, id: 42, role: "librarian", name: "Rita Librarian" },
  });
}

function signInAsMember() {
  useAuthStore.setState({ token: "test-token", user: testUser });
}

function serveRemovableBook() {
  const removable = {
    ...testBooks[0],
    available_copies: testBooks[0].total_copies,
  };
  server.use(
    http.get(`${API_URL}/api/v1/books/:id`, ({ params }) => {
      if (Number(params.id) === removable.id) {
        return HttpResponse.json(removable);
      }
      return HttpResponse.json({ errors: ["Not found"] }, { status: 404 });
    }),
  );
}

async function openDetailAsLibrarian() {
  serveRemovableBook();
  signInAsLibrarian();
  const user = userEvent.setup();
  renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });
  await screen.findByRole("heading", {
    level: 1,
    name: /the pragmatic programmer/i,
  });
  return user;
}

describe("DangerZone on BookDetailPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it("is hidden for members", async () => {
    signInAsMember();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /the pragmatic programmer/i,
    });

    expect(
      screen.queryByRole("heading", { name: /danger zone/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /remove from catalog/i }),
    ).not.toBeInTheDocument();
  });

  it("shows the Danger zone trigger for librarians", async () => {
    await openDetailAsLibrarian();

    expect(
      screen.getByRole("heading", { name: /danger zone/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /remove from catalog/i }),
    ).toBeInTheDocument();
  });

  it("is hidden when the book has copies on loan", async () => {
    signInAsLibrarian();
    renderWithProviders(<AppRoutes />, { initialEntries: ["/books/1"] });

    await screen.findByRole("heading", {
      level: 1,
      name: /the pragmatic programmer/i,
    });

    expect(
      screen.queryByRole("heading", { name: /danger zone/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /remove from catalog/i }),
    ).not.toBeInTheDocument();
  });

  it("reveals the inline confirmation on click and focuses Yes, remove", async () => {
    const user = await openDetailAsLibrarian();

    const trigger = screen.getByRole("button", {
      name: /remove from catalog/i,
    });
    await user.click(trigger);

    const confirm = await screen.findByRole("button", { name: /yes, remove/i });
    expect(confirm).toHaveFocus();
    expect(
      screen.getByText(/this removes the book from the catalog/i),
    ).toBeInTheDocument();
  });

  it("cancel reverts to the trigger and restores focus", async () => {
    const user = await openDetailAsLibrarian();

    await user.click(
      screen.getByRole("button", { name: /remove from catalog/i }),
    );
    await screen.findByRole("button", { name: /yes, remove/i });

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    const trigger = screen.getByRole("button", {
      name: /remove from catalog/i,
    });
    expect(trigger).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: /yes, remove/i }),
    ).not.toBeInTheDocument();
  });

  it("removes the book and navigates to the catalog on success", async () => {
    const user = await openDetailAsLibrarian();

    await user.click(
      screen.getByRole("button", { name: /remove from catalog/i }),
    );
    await user.click(screen.getByRole("button", { name: /yes, remove/i }));

    expect(
      await screen.findByRole("heading", { level: 1, name: /the collection/i }),
    ).toBeInTheDocument();
  });

  it("treats a 404 (already removed) as success and navigates away", async () => {
    server.use(
      http.delete(`${API_URL}/api/v1/books/:id`, () =>
        HttpResponse.json({ errors: ["Not found"] }, { status: 404 }),
      ),
    );

    const user = await openDetailAsLibrarian();

    await user.click(
      screen.getByRole("button", { name: /remove from catalog/i }),
    );
    await user.click(screen.getByRole("button", { name: /yes, remove/i }));

    expect(
      await screen.findByRole("heading", { level: 1, name: /the collection/i }),
    ).toBeInTheDocument();
  });

  it("surfaces the server message on a 422 with active borrowings", async () => {
    server.use(
      http.delete(`${API_URL}/api/v1/books/:id`, () =>
        HttpResponse.json(
          { errors: ["A book with active borrowings cannot be removed"] },
          { status: 422 },
        ),
      ),
    );

    const user = await openDetailAsLibrarian();

    await user.click(
      screen.getByRole("button", { name: /remove from catalog/i }),
    );
    await user.click(screen.getByRole("button", { name: /yes, remove/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /active borrowings cannot be removed/i,
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /the pragmatic programmer/i,
      }),
    ).toBeInTheDocument();
  });

  it("shows a fallback message when the network fails", async () => {
    server.use(
      http.delete(`${API_URL}/api/v1/books/:id`, () => HttpResponse.error()),
    );

    const user = await openDetailAsLibrarian();

    await user.click(
      screen.getByRole("button", { name: /remove from catalog/i }),
    );
    await user.click(screen.getByRole("button", { name: /yes, remove/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        /could not remove this book/i,
      ),
    );
  });
});
