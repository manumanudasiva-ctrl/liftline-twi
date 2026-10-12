export default function ScreenSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 py-5" aria-label="Loading" role="status">
      <div className="h-5 w-24 animate-pulse rounded bg-zinc-800" />
      <div className="h-10 w-3/4 animate-pulse rounded bg-zinc-800" />
      {Array.from({ length: rows }, (_, index) => (
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" key={index}>
          <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-800" />
          <div className="h-20 animate-pulse rounded-xl bg-zinc-800/80" />
        </div>
      ))}
      <span className="sr-only">Loading your progress</span>
    </div>
  );
}
