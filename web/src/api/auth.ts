import { z } from "zod";
import type { LoginInput, RegisterInput } from "../features/auth/schemas";
import { apiFetch } from "./client";

const userSchema = z.object({
  id: z.number().int(),
  email_address: z.string(),
  name: z.string(),
  role: z.enum(["member", "librarian"]),
  created_at: z.string(),
});

const authSuccessSchema = z.object({
  token: z.string(),
  user: userSchema,
});

export type AuthSuccess = z.infer<typeof authSuccessSchema>;

export async function login(
  input: LoginInput,
  signal?: AbortSignal,
): Promise<AuthSuccess> {
  const data = await apiFetch<unknown>("/api/v1/sessions", {
    method: "POST",
    body: input,
    signal,
  });
  return authSuccessSchema.parse(data);
}

export async function register(
  input: RegisterInput,
  signal?: AbortSignal,
): Promise<AuthSuccess> {
  const data = await apiFetch<unknown>("/api/v1/users", {
    method: "POST",
    body: input,
    signal,
  });
  return authSuccessSchema.parse(data);
}
