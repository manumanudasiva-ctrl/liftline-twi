export default function ScreenSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 py-5" aria-label="Loading" role="status" data-testid="skeleton">
      <div className="skeleton-shimmer h-5 w-24 rounded bg-zinc-800" />
      <div className="skeleton-shimmer h-10 w-3/4 rounded bg-zinc-800" />
      {Array.from({ length: rows }, (_, index) => (
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" key={index}>
          <div className="skeleton-shimmer h-4 w-1/3 rounded bg-zinc-800" />
          <div className="skeleton-shimmer h-20 rounded-xl bg-zinc-800/80" />
        </div>
      ))}
      <span className="sr-only">Loading your progress</span>
    </div>
  );
}
