export const segmentedControlStyles =
  "flex gap-1 rounded-xl border border-border bg-surface p-1";

export function segmentedItemStyles(active: boolean, className = "") {
  return `inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
    active
      ? "border-border bg-surface-2 text-primary"
      : "border-transparent text-secondary hover:text-primary"
  } ${className}`.trim();
}
