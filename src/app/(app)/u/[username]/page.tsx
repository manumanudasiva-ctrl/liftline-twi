import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Flame } from "lucide-react";
import { ApproveRequestForm, DeclineForm, FollowButton } from "@/components/people/PeopleActions";
import CountUpNumber from "@/components/progress/CountUpNumber";
import ProgressSection from "@/components/progress/ProgressSection";
import { createClient } from "@/lib/supabase/server";
import { todayMadrid } from "@/lib/dates";
import type { Database } from "@/lib/types/db";

export type ProfileSummary = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  is_me: boolean;
  my_follow_status: "pending" | "accepted" | null;
  their_follow_status: "pending" | "accepted" | null;
  followers_count: number;
  following_count: number;
  can_view_progress: boolean;
  kg_hidden: boolean;
  goal_type: string | null;
  goal_text: string | null;
  target_date: string | null;
  checked_in_today: boolean | null;
};

function initials(displayName: string) {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "L";
}

function goalLabel(goalType: string | null) {
  return goalType ? goalType.replace("_", " ") : "Goal";
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase.rpc("get_profile_summary", { p_username: username });
  if (error || !data?.[0]) {
    notFound();
  }

  const summary = data[0] as ProfileSummary;
  const today = todayMadrid();
  const firstDay = shiftDate(today, -55);
  const { data: checkinRows } = summary.can_view_progress
    ? await supabase.from("checkins").select("checkin_date").eq("user_id", summary.id).gte("checkin_date", firstDay).lte("checkin_date", today)
    : { data: [] };
  const { data: headlineSeries } = summary.can_view_progress
    ? await supabase.rpc("get_progress_series", { p_user_id: summary.id })
    : { data: [] };
  const { data: profile } = await supabase.from("profiles").select("avatar_url").eq("id", summary.id).maybeSingle();
  const checkinDates = new Set((checkinRows ?? []).map((row) => row.checkin_date));
  const progressSeries = (headlineSeries ?? []) as Database["public"]["Functions"]["get_progress_series"]["Returns"];
  const liftPoints = progressSeries.filter((point) => point.series === "lift");
  const bestLiftPoint = liftPoints.reduce<(typeof liftPoints)[number] | null>((best, point) => !best || Number(point.value) > Number(best.value) ? point : best, null);
  const bestLift = bestLiftPoint ? Number(bestLiftPoint.value) : null;
  const bestLiftName = bestLiftPoint?.exercise_name ?? "Best lift";
  const bestLiftSeries = bestLiftPoint ? liftPoints.filter((point) => point.exercise_id === bestLiftPoint.exercise_id) : [];
  const firstLift = bestLiftSeries[0] ? Number(bestLiftSeries[0].value) : null;
  const latestLift = bestLiftSeries.at(-1) ? Number(bestLiftSeries.at(-1)?.value) : null;
  const strengthProgressPct = bestLiftPoint?.unit === "pct"
    ? latestLift
    : firstLift !== null && latestLift !== null && firstLift !== 0
      ? (latestLift / firstLift - 1) * 100
      : null;
  let streak = 0;
  for (let offset = 0; offset < 56 && checkinDates.has(shiftDate(today, -offset)); offset += 1) streak += 1;
  const { data: latestCard } = summary.is_me
    ? await supabase.from("weekly_cards").select("bullets, acknowledged_at").order("created_at", { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  const firstBullet = latestCard?.acknowledged_at && Array.isArray(latestCard.bullets) && latestCard.bullets[0] && typeof latestCard.bullets[0] === "object" && "text" in latestCard.bullets[0]
    ? String((latestCard.bullets[0] as { text: unknown }).text)
    : null;

  return (
    <section className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`rounded-full ${summary.checked_in_today ? "ring-2 ring-lime-400 ring-offset-2 ring-offset-zinc-950" : ""}`} data-testid="avatar-ring">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lime-400 text-xl font-bold text-zinc-950" data-testid="profile-avatar" aria-label={`${summary.display_name} profile avatar`}>
              {profile?.avatar_url ? <img className="h-full w-full object-cover" src={profile.avatar_url} alt="" /> : initials(summary.display_name)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-100">{summary.display_name}</h1>
              {summary.checked_in_today && <span className="rounded-full bg-lime-400 px-2.5 py-1 text-xs font-bold text-zinc-950">Checked in today ✓</span>}
            </div>
            <p className="truncate text-sm text-zinc-500">@{summary.username}</p>
          </div>
        </div>
        {summary.is_me && (
          <Link className="min-h-11 shrink-0 rounded-xl border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-300 hover:border-lime-400 hover:text-lime-400" href="/settings">
            Edit profile
          </Link>
        )}
        {!summary.is_me && summary.their_follow_status === "pending" && (
          <div className="flex gap-2"><ApproveRequestForm followerId={summary.id} /><DeclineForm followerId={summary.id} /></div>
        )}
        {!summary.is_me && (
          <FollowButton
            targetId={summary.id}
            status={summary.my_follow_status}
          />
        )}
      </div>

      {summary.bio && <p className="mt-5 whitespace-pre-wrap text-zinc-300">{summary.bio}</p>}

      <div className="mt-5 grid grid-cols-3 gap-2 text-center" data-testid="profile-stats">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 py-3"><strong className="block text-lg text-zinc-100">{summary.followers_count}</strong><span className="text-[11px] text-zinc-500">followers</span></div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 py-3"><strong className="block text-lg text-zinc-100">{summary.following_count}</strong><span className="text-[11px] text-zinc-500">following</span></div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 py-3"><strong className="flex items-center justify-center gap-1 text-lg text-zinc-100">{summary.can_view_progress ? streak : "—"}<Flame className={summary.can_view_progress ? "streak-flame text-lime-400" : "text-zinc-600"} data-testid="streak-flame" size={16} aria-hidden="true" /></strong><span className="text-[11px] text-zinc-500">streak</span></div>
      </div>

      {summary.can_view_progress && (
        <div className="mt-6 grid grid-cols-3 gap-2">
          <div className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Best PR</p><p className="mt-2 truncate text-lg font-black text-lime-400">{bestLift !== null && summary.kg_hidden ? <CountUpNumber value={latestLift ?? bestLift} decimals={1} suffix="%" /> : bestLift !== null ? <CountUpNumber value={bestLift} decimals={1} suffix=" kg" /> : "—"}</p>{strengthProgressPct !== null && <span data-testid="since-start-badge" className="mt-2 inline-flex max-w-full rounded-full bg-lime-400/10 px-2 py-1 text-[10px] font-bold text-lime-300"><CountUpNumber value={Math.abs(strengthProgressPct)} decimals={1} prefix={strengthProgressPct >= 0 ? "↑" : "↓"} suffix="% since start" /></span>}<p className="mt-1 truncate text-[11px] text-zinc-500">{bestLiftName}</p></div>
          <div className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Check-ins</p><p className="mt-2 text-lg font-black text-zinc-100"><CountUpNumber value={checkinDates.size} /> <span className="text-sm text-zinc-500">/56</span></p><p className="mt-1 text-[11px] text-zinc-500">days showing up</p></div>
          <div className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3"><p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">Streak <Flame className="streak-flame text-lime-400" data-testid="streak-flame" size={13} aria-hidden="true" /></p><p className="mt-2 text-lg font-black text-zinc-100"><CountUpNumber value={streak} /> <span className="text-sm text-zinc-500">d</span></p><p className="mt-1 text-[11px] text-zinc-500">current run</p></div>
        </div>
      )}

      {summary.kg_hidden && <span className="mt-5 inline-flex rounded-full border border-lime-400/40 bg-lime-400/10 px-3 py-1 text-xs font-medium text-lime-300">Kg hidden</span>}

      {summary.can_view_progress && (
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" aria-labelledby="checkin-streak-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="checkin-streak-heading" className="text-sm font-semibold text-zinc-200">Last 8 weeks</h2>
            <span className="text-xs text-zinc-500">{[...checkinDates].length}/56 days</span>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5" data-testid="checkin-calendar" aria-label="Check-in activity for the last 8 weeks">
            {Array.from({ length: 56 }, (_, index) => {
              const date = new Date(`${firstDay}T12:00:00Z`);
              date.setUTCDate(date.getUTCDate() + index);
              const dateValue = date.toISOString().slice(0, 10);
              const hasCheckin = checkinDates.has(dateValue);
              return <span className={`aspect-square w-full rounded-sm border ${hasCheckin ? "border-lime-300 bg-lime-400" : "border-dashed border-zinc-700 bg-zinc-900"}`} key={dateValue} title={`${dateValue}: ${hasCheckin ? "checked in" : "no check-in"}`} aria-label={`${dateValue}: ${hasCheckin ? "checked in" : "no check-in"}`} />;
            })}
          </div>
        </section>
      )}

      {summary.can_view_progress && summary.goal_text && (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full bg-lime-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-lime-300">{goalLabel(summary.goal_type)}</span>
            {summary.target_date && <time className="text-xs text-zinc-500" dateTime={summary.target_date}>{summary.target_date}</time>}
          </div>
          <p className="mt-2 text-lg font-medium text-zinc-100">{summary.goal_text}</p>
        </div>
      )}

      {summary.is_me && (
        <Link className="mt-6 block rounded-2xl border border-lime-400/30 bg-lime-400/5 p-4 hover:border-lime-400/60" href="/insights">
          <p className="text-sm font-semibold text-lime-300">{latestCard ? "Your weekly card" : "Weekly insights"}</p>
          <p className="mt-2 text-sm text-zinc-300">{firstBullet ?? "Generate a five-bullet read on your recent training."}</p>
        </Link>
      )}

      <section id="progress" className="mt-8 border-t border-zinc-800 pt-6" aria-labelledby="progress-heading">
        <h2 id="progress-heading" className="text-xl font-semibold text-zinc-100">Progress</h2>
        <ProgressSection summary={summary} />
      </section>
    </section>
  );
}

function shiftDate(date: string, days: number) {
  const shifted = new Date(`${date}T12:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}
