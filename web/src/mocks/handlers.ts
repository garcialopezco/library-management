import { http, HttpResponse, type HttpHandler } from "msw";
import type { User } from "../store/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const testUser: User = {
  id: 1,
  email_address: "member@example.com",
  name: "Ada Lovelace",
  role: "member",
  created_at: "2026-04-21T12:00:00Z",
};

export const handlers: HttpHandler[] = [
  http.post(`${API_URL}/api/v1/sessions`, () =>
    HttpResponse.json({ token: "test-token", user: testUser }, { status: 201 }),
  ),
  http.post(`${API_URL}/api/v1/users`, () =>
    HttpResponse.json({ token: "test-token", user: testUser }, { status: 201 }),
  ),
];
