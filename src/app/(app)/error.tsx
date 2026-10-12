"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-[480px] items-center px-4 py-8">
      <section className="w-full rounded-2xl border border-red-400/30 bg-red-400/10 p-5 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-red-300">Something went wrong</p>
        <h1 className="mt-3 text-2xl font-bold text-zinc-100">That screen could not load.</h1>
        <p className="mt-2 text-sm text-zinc-300">Your data is safe. Try the request again.</p>
        <button className="mt-5 min-h-11 rounded-xl bg-lime-400 px-5 font-semibold text-zinc-950" onClick={reset} type="button">Try again</button>
      </section>
    </main>
  );
}
