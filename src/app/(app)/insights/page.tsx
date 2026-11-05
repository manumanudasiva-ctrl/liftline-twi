import GenerateCardForm from "@/components/insights/GenerateCardForm";
import WeeklyCardView from "@/components/insights/WeeklyCardView";
import { createClient } from "@/lib/supabase/server";
import type { WeeklyBullet, WeeklyCardViewModel } from "@/lib/ai/types";
import Link from "next/link";
import { categoryTabStyles, segmentedControlStyles } from "@/components/ui/SegmentedControl";
import { getCategoryDetails, isLogCategory, logCategories } from "@/lib/log-categories";

function readBullets(value: unknown): WeeklyBullet[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is WeeklyBullet => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    return (candidate.kind === "win" || candidate.kind === "stall" || candidate.kind === "suggestion") && typeof candidate.text === "string";
  });
}

type InsightsPageProps = { searchParams: Promise<{ category?: string | string[] | undefined }> };

export default async function InsightsPage({ searchParams }: InsightsPageProps) {
  const params = await searchParams;
  const requestedCategory = Array.isArray(params.category) ? params.category[0] : params.category;
  const activeCategory = isLogCategory(requestedCategory) ? requestedCategory : "weightlifting";
  const supabase = await createClient();
  const { data: card } = await supabase.from("weekly_cards").select("id, period_start, period_end, bullets, ai_run_id, is_fallback, acknowledged_at, created_at, category").eq("category", activeCategory).order("created_at", { ascending: false }).limit(1).maybeSingle();
  let viewModel: WeeklyCardViewModel | null = null;
  if (card) {
    const { data: run } = card.ai_run_id ? await supabase.from("ai_runs").select("provider, model").eq("id", card.ai_run_id).maybeSingle() : { data: null };
    viewModel = { id: card.id, periodStart: card.period_start, periodEnd: card.period_end, bullets: readBullets(card.bullets), aiRunId: card.ai_run_id, isFallback: card.is_fallback, acknowledgedAt: card.acknowledged_at, createdAt: card.created_at, provider: run?.provider ?? "openai", model: run?.model ?? "none", category: card.category };
  }

  return (
    <section className="py-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Insights</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-primary">Your weekly progress card</h1>
      <p className="mt-4 text-sm leading-6 text-secondary">A five-bullet summary of your recent training logs. It is advisory and not medical advice.</p>
      <div className={`${segmentedControlStyles} mt-6`} role="tablist" aria-label="Insights category">
        {logCategories.map((category) => {
          const details = getCategoryDetails(category);
          const selected = activeCategory === category;
          return <Link className={categoryTabStyles(selected, details.activeTabClassName)} href={`/insights?category=${category}`} role="tab" aria-selected={selected} key={category}>{details.tabLabel}</Link>;
        })}
      </div>
      {viewModel ? <WeeklyCardView card={viewModel} /> : <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-6"><p className="font-semibold text-primary">Your first card starts with a few logs.</p><p className="mt-2 text-sm leading-6 text-secondary">Record at least three lift or bodyweight entries, then generate a five-bullet summary.</p><Link className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-bold text-bg" href="/log">Log a session</Link></div>}
      <div className="mt-6"><GenerateCardForm category={activeCategory} /></div>
    </section>
  );
}
