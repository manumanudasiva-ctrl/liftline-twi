import Link from "next/link";
import { Clock3 } from "lucide-react";
import CompareView from "@/components/compare/CompareView";
import InsightsPanel from "@/components/insights/InsightsPanel";
import BodyweightChart from "@/components/progress/BodyweightChart";
import LogHistory from "@/components/progress/LogHistory";
import PRList from "@/components/progress/PRList";
import StrengthChart from "@/components/progress/StrengthChart";
import type { ProgressPoint } from "@/components/progress/types";
import { segmentedControlStyles, segmentedItemStyles } from "@/components/ui/SegmentedControl";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";

type ProgressTab = "strength" | "body" | "circle" | "insights" | "history";
const tabs: Array<{ value: Exclude<ProgressTab, "history">; label: string }> = [
  { value: "strength", label: "Strength" }, { value: "body", label: "Body" }, { value: "circle", label: "Circle" }, { value: "insights", label: "Insights" },
];

export default async function ProgressPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const read = (key: string) => Array.isArray(params[key]) ? params[key]?.[0] : params[key];
  const requested = read("tab");
  const activeTab: ProgressTab = requested && [...tabs.map((tab) => tab.value), "history"].includes(requested as ProgressTab) ? requested as ProgressTab : "strength";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  let panel: React.ReactNode;
  if (activeTab === "circle") {
    const metric = read("m");
    const initialMetric = metric === "progress_pct" || metric === "best_e1rm_kg" ? metric : "bw_ratio";
    const { data, error } = await supabase.rpc("get_pr_comparison");
    const rows = (data ?? []) as Database["public"]["Functions"]["get_pr_comparison"]["Returns"];
    const userIds = [...new Set(rows.map((row) => row.user_id))];
    const { data: profiles } = userIds.length ? await supabase.from("profiles").select("id, avatar_url").in("id", userIds) : { data: [] };
    const avatars = Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.avatar_url]));
    panel = error ? <p className="rounded-2xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">Could not load your comparison. Try again.</p> : <CompareView rows={rows} initialMetric={initialMetric} avatars={avatars} basePath="/progress?tab=circle" />;
  } else if (activeTab === "insights") {
    panel = <InsightsPanel category={read("category")} />;
  } else if (activeTab === "history") {
    panel = <LogHistory />;
  } else {
    const [{ data: series }, { data: settings }] = await Promise.all([
      supabase.rpc("get_progress_series", { p_user_id: user.id }),
      activeTab === "body" ? supabase.from("profile_settings").select("target_bodyweight_kg").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const progress = (series ?? []) as ProgressPoint[];
    panel = activeTab === "body" ? <BodyweightChart data={progress} isOwner targetBodyweightKg={settings?.target_bodyweight_kg ?? null} /> : <div className="space-y-8"><StrengthChart data={progress} /><PRList data={progress} /></div>;
  }

  return <section className="py-6"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Progress</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">Your numbers</h1></div><Link className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl ${activeTab === "history" ? "bg-surface-2 text-accent" : "text-secondary hover:bg-surface hover:text-primary"}`} href="/progress?tab=history" aria-label="Log history"><Clock3 size={22} aria-hidden="true" /></Link></div><nav className={`${segmentedControlStyles} mt-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`} aria-label="Progress views">{tabs.map((tab) => <Link className={segmentedItemStyles(activeTab === tab.value, "flex-1")} href={`/progress?tab=${tab.value}`} key={tab.value} aria-current={activeTab === tab.value ? "page" : undefined}>{tab.label}</Link>)}</nav><div className="mt-7">{panel}</div></section>;
}
