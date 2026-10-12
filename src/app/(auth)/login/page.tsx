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
    <main className="min-h-screen bg-zinc-950 px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[480px] flex-col justify-center">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime-400">LiftLine</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.05em] text-zinc-100">LiftLine — progress, not likes.</h1>
          <p className="mt-3 max-w-sm text-zinc-400">Keep your training goals, progress and privacy in one place.</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-2xl shadow-black/30 sm:p-6">
          <div className="grid grid-cols-2 rounded-xl bg-zinc-950 p-1" role="tablist" aria-label="Authentication mode">
            <button
              className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${mode === "signin" ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>
            <button
              className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${mode === "signup" ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}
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
              <label className="block text-sm font-medium text-zinc-200">
                Display name
                <input
                  className="mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30"
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="block text-sm font-medium text-zinc-200">
              Email
              <input
                className="mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="block text-sm font-medium text-zinc-200">
              Password
              <input
                className="mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
            </label>

            {error && (
              <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">
                {error}
              </p>
            )}
            {message && <p className="rounded-xl border border-lime-400/30 bg-lime-400/10 px-3 py-3 text-sm text-lime-200">{message}</p>}

            <button
              className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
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
