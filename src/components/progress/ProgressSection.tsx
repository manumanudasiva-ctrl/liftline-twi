import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import BodyweightChart from "@/components/progress/BodyweightChart";
import PRList from "@/components/progress/PRList";
import StrengthChart from "@/components/progress/StrengthChart";
import type { ProgressPoint } from "@/components/progress/types";

type ProgressSummary = {
  id: string;
  is_me: boolean;
  can_view_progress: boolean;
};

export default async function ProgressSection({ summary }: { summary: ProgressSummary }) {
  if (!summary.can_view_progress) {
    return (
      <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium text-primary">This profile is private</p>
        <p className="mt-1 text-sm text-muted">Progress is shared only with approved followers.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data: series }, { data: settings }] = await Promise.all([
    supabase.rpc("get_progress_series", { p_user_id: summary.id }),
    summary.is_me
      ? supabase.from("profile_settings").select("target_bodyweight_kg").eq("user_id", summary.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const progress = (series ?? []) as ProgressPoint[];
  const targetBodyweightKg = settings?.target_bodyweight_kg ?? null;

  if (progress.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-4">
        <p className="font-medium text-primary">No progress logged yet.</p>
        {summary.is_me && <Link className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-bg" href="/log">Log your first set</Link>}
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-8">
      <StrengthChart data={progress} />
      <BodyweightChart data={progress} isOwner={summary.is_me} targetBodyweightKg={targetBodyweightKg} />
      <PRList data={progress} />
    </div>
  );
}
