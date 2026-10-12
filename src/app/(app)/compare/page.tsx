import CompareView from "@/components/compare/CompareView";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";

type Metric = "bw_ratio" | "progress_pct" | "best_e1rm_kg";
const validMetrics: Metric[] = ["bw_ratio", "progress_pct", "best_e1rm_kg"];

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const metric = validMetrics.includes(m as Metric) ? m as Metric : "bw_ratio";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_pr_comparison");
  const rows = (data ?? []) as Database["public"]["Functions"]["get_pr_comparison"]["Returns"];

  return (
    <section className="py-5">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">Compare</p>
        <h1 className="mt-2 text-3xl font-black tracking-[-0.04em] text-zinc-100">Your circle</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Mutual follows only. Not a leaderboard.</p>
      </div>
      {error ? <p className="rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-4 text-sm text-red-200" role="alert">Could not load your comparison. Try again.</p> : <CompareView rows={rows} initialMetric={metric} />}
    </section>
  );
}
