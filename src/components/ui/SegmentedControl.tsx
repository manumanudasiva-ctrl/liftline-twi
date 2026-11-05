const segmentedItemChrome =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[10px] border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export const segmentedControlStyles =
  "flex gap-1 rounded-xl border border-border bg-surface p-1";

export function segmentedItemStyles(active: boolean, className = "") {
  return `${segmentedItemChrome} shrink-0 px-4 text-sm ${
    active
      ? "border-border bg-surface-2 text-primary"
      : "border-transparent text-secondary hover:text-primary"
  } ${className}`.trim();
}

export function categoryTabStyles(active: boolean, activeClassName: string) {
  return `${segmentedItemChrome} flex-1 px-2 text-sm ${
    active ? activeClassName : "border-transparent text-secondary hover:text-primary"
  }`.trim();
}
