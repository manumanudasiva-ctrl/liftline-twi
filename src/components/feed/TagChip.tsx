import type { Database } from "@/lib/types/db";
import { Apple, Heart, Wrench, type LucideIcon } from "lucide-react";

export type CommentTag = Database["public"]["Enums"]["comment_tag"];

const tagDetails: Record<CommentTag, { label: string; icon: LucideIcon; className: string }> = {
  form_tip: { label: "Form tip", icon: Wrench, className: "border-sky-400/40 bg-sky-400/10 text-sky-300" },
  encouragement: { label: "Encouragement", icon: Heart, className: "border-lime-400/40 bg-lime-400/10 text-lime-300" },
  nutrition_idea: { label: "Nutrition idea", icon: Apple, className: "border-amber-400/40 bg-amber-400/10 text-amber-300" },
};

export default function TagChip({ tag }: { tag: CommentTag }) {
  const details = tagDetails[tag];
  const Icon = details.icon;

  return (
    <span className={`tag-chip-pop inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold ${details.className}`} data-testid="tag-chip">
      <Icon size={14} aria-hidden="true" />
      {details.label}
    </span>
  );
}
