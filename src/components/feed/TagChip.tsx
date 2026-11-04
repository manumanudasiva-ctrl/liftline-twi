import type { Database } from "@/lib/types/db";

export type CommentTag = Database["public"]["Enums"]["comment_tag"];

const tagDetails: Record<CommentTag, { label: string; dotClassName: string }> = {
  form_tip: { label: "Form tip", dotClassName: "bg-calisthenics" },
  encouragement: { label: "Encouragement", dotClassName: "bg-mobility" },
  nutrition_idea: { label: "Nutrition idea", dotClassName: "bg-cardio" },
};

export default function TagChip({ tag }: { tag: CommentTag }) {
  const details = tagDetails[tag];
  return (
    <span className="tag-chip-pop inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-secondary" data-testid="tag-chip">
      <span className={`h-1.5 w-1.5 rounded-full ${details.dotClassName}`} aria-hidden="true" />
      {details.label}
    </span>
  );
}
