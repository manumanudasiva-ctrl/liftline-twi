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
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, avatar_url").in("id", userIds)
    : { data: [] };
  const avatars = Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.avatar_url]));

  return (
    <section className="py-6">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Compare</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">Your circle</h1>
        <p className="mt-2 text-sm leading-6 text-secondary">Mutual follows only. Not a leaderboard.</p>
      </div>
      {error ? <p className="rounded-2xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">Could not load your comparison. Try again.</p> : <CompareView rows={rows} initialMetric={metric} avatars={avatars} />}
    </section>
  );
}
