import type { Database } from "@/lib/types/db";

export type CommentTag = Database["public"]["Enums"]["comment_tag"];

const tagDetails: Record<CommentTag, { label: string; icon: string; className: string }> = {
  form_tip: { label: "Form tip", icon: "🛠", className: "border-sky-400/40 bg-sky-400/10 text-sky-300" },
  encouragement: { label: "Encouragement", icon: "💪", className: "border-lime-400/40 bg-lime-400/10 text-lime-300" },
  nutrition_idea: { label: "Nutrition idea", icon: "🥗", className: "border-amber-400/40 bg-amber-400/10 text-amber-300" },
};

export default function TagChip({ tag }: { tag: CommentTag }) {
  const details = tagDetails[tag];

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium ${details.className}`}>
      <span aria-hidden="true">{details.icon}</span>
      {details.label}
    </span>
  );
}
