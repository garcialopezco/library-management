import { useState } from "react";
import heroImage from "../assets/hero-library.webp";
import { BadgeIcon, BuildingIcon } from "../features/auth/icons";
import { LoginForm } from "../features/auth/LoginForm";
import { RegisterForm } from "../features/auth/RegisterForm";

type Tab = "login" | "register";

const noop = () => {};

export default function LoginPage() {
  const [tab, setTab] = useState<Tab>("login");

  const isLogin = tab === "login";

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section
        aria-hidden="true"
        style={{ backgroundImage: `url(${heroImage})` }}
        className="relative hidden overflow-hidden bg-primary bg-cover bg-center bg-blend-multiply lg:flex lg:w-7/12 lg:flex-col lg:justify-between lg:p-16"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/40 to-transparent" />
        <p className="relative font-display text-3xl italic tracking-tight text-surface">
          The Archivist
        </p>
        <div className="relative max-w-xl">
          <p className="font-display text-5xl leading-tight tracking-tight text-surface">
            A sanctuary for the <span className="italic">curious mind.</span>
          </p>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-surface/80">
            Borrow books, track your loans, and keep the community library
            running without the spreadsheet chaos.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen w-full flex-col justify-center bg-surface px-6 py-12 md:px-16 lg:w-5/12 lg:px-24">
        <div className="mx-auto w-full max-w-md">
          <header className="mb-10 text-center lg:mb-8 lg:text-left">
            <h1 className="font-display text-3xl italic tracking-tight text-primary lg:text-2xl">
              The Archivist
            </h1>
            <p className="mt-2 font-display text-lg text-on-surface/70 lg:hidden">
              A sanctuary for the curious mind.
            </p>
          </header>

          <div
            role="tablist"
            aria-label="Authentication"
            className="mx-auto mb-10 flex w-max items-center rounded-full bg-surface-container-low p-1.5 shadow-sm"
          >
            <button
              role="tab"
              type="button"
              id="tab-login"
              aria-selected={isLogin}
              aria-controls="panel-login"
              onClick={() => setTab("login")}
              className={`rounded-full px-6 py-2.5 font-sans text-sm uppercase tracking-wide transition-colors ${
                isLogin
                  ? "bg-surface font-semibold text-primary shadow"
                  : "font-medium text-on-surface/70 hover:text-primary"
              }`}
            >
              Log in
            </button>
            <button
              role="tab"
              type="button"
              id="tab-register"
              aria-selected={!isLogin}
              aria-controls="panel-register"
              onClick={() => setTab("register")}
              className={`rounded-full px-6 py-2.5 font-sans text-sm uppercase tracking-wide transition-colors ${
                !isLogin
                  ? "bg-surface font-semibold text-primary shadow"
                  : "font-medium text-on-surface/70 hover:text-primary"
              }`}
            >
              Register
            </button>
          </div>

          <div className="mb-8">
            <h2
              id="auth-heading"
              className="font-display text-3xl text-primary"
            >
              {isLogin ? "Welcome back" : "Join the archive"}
            </h2>
            <p className="mt-2 text-sm text-on-surface/70">
              {isLogin
                ? "Sign in to see your loans and browse the catalog."
                : "Create an account to start borrowing books today."}
            </p>
          </div>

          {isLogin ? (
            <div
              role="tabpanel"
              id="panel-login"
              aria-labelledby="tab-login"
              key="login"
            >
              <LoginForm />
            </div>
          ) : (
            <div
              role="tabpanel"
              id="panel-register"
              aria-labelledby="tab-register"
              key="register"
            >
              <RegisterForm />
            </div>
          )}

          <div className="mt-12 flex items-center justify-center gap-4">
            <div className="h-px w-1/4 bg-surface-container-high" />
            <span className="font-sans text-[11px] uppercase tracking-wider text-on-surface/50">
              Or continue with
            </span>
            <div className="h-px w-1/4 bg-surface-container-high" />
          </div>

          <div className="mt-8 flex justify-center gap-6">
            <button
              type="button"
              onClick={noop}
              aria-label="Continue with institution SSO"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <BuildingIcon className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={noop}
              aria-label="Continue with library card"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <BadgeIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
