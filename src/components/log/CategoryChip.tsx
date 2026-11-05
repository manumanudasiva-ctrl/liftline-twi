import { getCategoryDetails, type LogCategory } from "@/lib/log-categories";

export default function CategoryChip({ category }: { category: LogCategory }) {
  const details = getCategoryDetails(category);
  return (
    <span className="tag-chip-pop inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-secondary">
      <span className={`h-1.5 w-1.5 rounded-full ${details.dotClassName}`} aria-hidden="true" />
      {details.label}
    </span>
  );
}
