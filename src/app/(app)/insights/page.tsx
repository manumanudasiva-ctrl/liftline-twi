import GenerateCardForm from "@/components/insights/GenerateCardForm";
import WeeklyCardView from "@/components/insights/WeeklyCardView";
import { createClient } from "@/lib/supabase/server";
import type { WeeklyBullet, WeeklyCardViewModel } from "@/lib/ai/types";
import Link from "next/link";

function readBullets(value: unknown): WeeklyBullet[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is WeeklyBullet => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    return (candidate.kind === "win" || candidate.kind === "stall" || candidate.kind === "suggestion") && typeof candidate.text === "string";
  });
}

export default async function InsightsPage() {
  const supabase = await createClient();
  const { data: card } = await supabase.from("weekly_cards").select("id, period_start, period_end, bullets, ai_run_id, is_fallback, acknowledged_at, created_at").order("created_at", { ascending: false }).limit(1).maybeSingle();
  let viewModel: WeeklyCardViewModel | null = null;
  if (card) {
    const { data: run } = card.ai_run_id ? await supabase.from("ai_runs").select("provider, model").eq("id", card.ai_run_id).maybeSingle() : { data: null };
    viewModel = { id: card.id, periodStart: card.period_start, periodEnd: card.period_end, bullets: readBullets(card.bullets), aiRunId: card.ai_run_id, isFallback: card.is_fallback, acknowledgedAt: card.acknowledged_at, createdAt: card.created_at, provider: run?.provider ?? "openai", model: run?.model ?? "none" };
  }

  return (
    <section className="py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime-400">Insights</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">Your weekly progress card</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">A five-bullet summary of your recent training logs. It is advisory and not medical advice.</p>
      {viewModel ? <WeeklyCardView card={viewModel} /> : <div className="mt-6 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/60 p-5"><p className="font-semibold text-zinc-100">Your first card starts with a few logs.</p><p className="mt-2 text-sm leading-6 text-zinc-400">Record at least three lift or bodyweight entries, then generate a five-bullet summary.</p><Link className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-lime-400 px-4 text-sm font-bold text-zinc-950" href="/log">Log a session</Link></div>}
      <div className="mt-6"><GenerateCardForm /></div>
    </section>
  );
}
