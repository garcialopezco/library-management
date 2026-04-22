import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { ApiError } from "../../api/client";
import { login } from "../../api/auth";
import { useAuthStore } from "../../store/authStore";
import { ArrowRightIcon, LockIcon, MailIcon } from "./icons";
import { loginSchema, type LoginInput } from "./schemas";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Invalid email or password.";
  }
  if (
    error instanceof ApiError &&
    error.data &&
    typeof error.data === "object" &&
    "errors" in error.data &&
    Array.isArray((error.data as { errors: unknown }).errors)
  ) {
    const errors = (error.data as { errors: string[] }).errors;
    return errors[0] ?? "Something went wrong. Try again.";
  }
  return "Could not reach the library. Check your connection and try again.";
}

export function LoginForm() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.login);

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email_address: "", password: "" },
  });

  const mutation = useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigate("/books", { replace: true });
    },
  });

  const onSubmit = (values: LoginInput) => mutation.mutate(values);

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      aria-labelledby="auth-heading"
    >
      <div className="space-y-2">
        <label
          htmlFor="login-email"
          className="block font-sans text-[11px] font-semibold uppercase tracking-wider text-on-surface/70"
        >
          Email
        </label>
        <div className="group relative">
          <MailIcon className="pointer-events-none absolute inset-y-0 left-4 my-auto h-5 w-5 text-on-surface/50 transition-colors group-focus-within:text-primary" />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={errors.email_address ? "true" : "false"}
            aria-describedby={
              errors.email_address ? "login-email-error" : undefined
            }
            className="w-full rounded-md border-0 bg-surface-container-low py-4 pl-12 pr-4 font-sans text-base text-on-surface placeholder:text-on-surface/40 focus:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary/30"
            {...field("email_address")}
          />
          {errors.email_address ? (
            <p
              id="login-email-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {errors.email_address.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="login-password"
          className="block font-sans text-[11px] font-semibold uppercase tracking-wider text-on-surface/70"
        >
          Password
        </label>
        <div className="group relative">
          <LockIcon className="pointer-events-none absolute inset-y-0 left-4 my-auto h-5 w-5 text-on-surface/50 transition-colors group-focus-within:text-primary" />
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="At least 8 characters"
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={
              errors.password ? "login-password-error" : undefined
            }
            className="w-full rounded-md border-0 bg-surface-container-low py-4 pl-12 pr-4 font-sans text-base text-on-surface placeholder:text-on-surface/40 focus:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary/30"
            {...field("password")}
          />
          {errors.password ? (
            <p
              id="login-password-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>
      </div>

      {mutation.isError ? (
        <p role="alert" className="text-sm text-error">
          {errorMessage(mutation.error)}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={mutation.isPending}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-primary py-4 font-sans text-sm font-semibold uppercase tracking-wide text-surface transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {mutation.isPending ? "Signing in..." : "Sign in"}
        {mutation.isPending ? null : <ArrowRightIcon className="h-4 w-4" />}
      </button>
    </form>
  );
}
