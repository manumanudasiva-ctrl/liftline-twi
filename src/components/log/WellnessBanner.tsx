import type { WellnessSuggestion } from "@/lib/wellness";

export default function WellnessBanner({ suggestion }: { suggestion: WellnessSuggestion }) {
  return (
    <aside className="rounded-xl border border-accent bg-surface-2 px-4 py-4" aria-label="Warm-up suggestion">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Today&apos;s suggestion</p>
      <p className="mt-2 text-sm leading-6 text-primary">{suggestion.message}</p>
      <p className="mt-2 text-xs leading-6 text-muted">{suggestion.disclaimer}</p>
    </aside>
  );
}
