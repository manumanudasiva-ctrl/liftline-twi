"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsPending(true);

    const supabase = createClient();
    const result =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName } },
          });

    setIsPending(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    if (result.data.session) {
      router.replace("/feed");
      router.refresh();
      return;
    }

    setMessage("Check your email to confirm your account, then sign in.");
  }

  return (
    <main className="min-h-screen bg-bg px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[480px] flex-col justify-center">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">LiftLine</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-primary">LiftLine — progress, not likes.</h1>
          <p className="mt-4 max-w-sm text-secondary">Keep your training goals, progress and privacy in one place.</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/30 sm:p-6">
          <div className="grid grid-cols-2 rounded-xl bg-bg p-1" role="tablist" aria-label="Authentication mode">
            <button
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition ${mode === "signin" ? "bg-surface-2 text-primary" : "text-muted hover:text-primary"}`}
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>
            <button
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition ${mode === "signup" ? "bg-surface-2 text-primary" : "text-muted hover:text-primary"}`}
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
            >
              Create account
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label className="block text-sm font-medium text-primary">
                Display name
                <input
                  className="mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-4 text-base outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent"
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="block text-sm font-medium text-primary">
              Email
              <input
                className="mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-4 text-base outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="block text-sm font-medium text-primary">
              Password
              <input
                className="mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-4 text-base outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
            </label>

            {error && (
              <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">
                {error}
              </p>
            )}
            {message && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning">{message}</p>}

            <button
              className="min-h-12 w-full rounded-xl bg-accent px-4 font-semibold text-bg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isPending}
            >
              {isPending ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
