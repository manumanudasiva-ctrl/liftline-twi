"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-[480px] items-center px-4 py-8">
      <section className="w-full rounded-2xl border border-warning bg-surface-2 p-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-warning">Something went wrong</p>
        <h1 className="mt-4 text-2xl font-semibold text-primary">That screen could not load.</h1>
        <p className="mt-2 text-sm text-secondary">Your data is safe. Try the request again.</p>
        <button className="mt-6 min-h-11 rounded-xl bg-accent px-6 font-semibold text-bg" onClick={reset} type="button">Try again</button>
      </section>
    </main>
  );
}
