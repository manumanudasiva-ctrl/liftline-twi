import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApproveRequestForm, DeclineForm, FollowButton } from "@/components/people/PeopleActions";
import ProgressSection from "@/components/progress/ProgressSection";
import { createClient } from "@/lib/supabase/server";
import { todayMadrid } from "@/lib/dates";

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
  const fourteenDaysAgo = new Date(`${today}T12:00:00Z`);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);
  const firstDay = fourteenDaysAgo.toISOString().slice(0, 10);
  const { data: checkinRows } = summary.can_view_progress
    ? await supabase.from("checkins").select("checkin_date").eq("user_id", summary.id).gte("checkin_date", firstDay).lte("checkin_date", today)
    : { data: [] };
  const checkinDates = new Set((checkinRows ?? []).map((row) => row.checkin_date));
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
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-lime-400 text-xl font-bold text-zinc-950" aria-label={`${summary.display_name} initials`}>
            {initials(summary.display_name)}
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

      <div className="mt-5 flex gap-5 text-sm text-zinc-400">
        <span><strong className="text-zinc-100">{summary.followers_count}</strong> followers</span>
        <span><strong className="text-zinc-100">{summary.following_count}</strong> following</span>
      </div>

      {summary.kg_hidden && <span className="mt-5 inline-flex rounded-full border border-lime-400/40 bg-lime-400/10 px-3 py-1 text-xs font-medium text-lime-300">Kg hidden</span>}

      {summary.can_view_progress && (
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" aria-labelledby="checkin-streak-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="checkin-streak-heading" className="text-sm font-semibold text-zinc-200">Last 14 days</h2>
            <span className="text-xs text-zinc-500">{[...checkinDates].length}/14 days</span>
          </div>
          <div className="mt-4 flex justify-between gap-1" aria-label="Check-in activity for the last 14 days">
            {Array.from({ length: 14 }, (_, index) => {
              const date = new Date(`${firstDay}T12:00:00Z`);
              date.setUTCDate(date.getUTCDate() + index);
              const dateValue = date.toISOString().slice(0, 10);
              const hasCheckin = checkinDates.has(dateValue);
              return <span className={`h-3 w-3 rounded-full ${hasCheckin ? "bg-lime-400" : "bg-zinc-700"}`} key={dateValue} title={`${dateValue}: ${hasCheckin ? "checked in" : "no check-in"}`} aria-label={`${dateValue}: ${hasCheckin ? "checked in" : "no check-in"}`} />;
            })}
          </div>
        </section>
      )}

      {summary.can_view_progress && summary.goal_text && (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime-400">{goalLabel(summary.goal_type)}</p>
            {summary.target_date && <time className="text-xs text-zinc-500" dateTime={summary.target_date}>{summary.target_date}</time>}
          </div>
          <p className="mt-2 text-lg font-medium text-zinc-100">{summary.goal_text}</p>
        </div>
      )}

      {summary.is_me && latestCard && (
        <Link className="mt-6 block rounded-2xl border border-lime-400/30 bg-lime-400/5 p-4 hover:border-lime-400/60" href="/insights">
          <p className="text-sm font-semibold text-lime-300">Your weekly card</p>
          <p className="mt-2 text-sm text-zinc-300">{firstBullet ?? "Your latest card is ready to review."}</p>
        </Link>
      )}

      <section id="progress" className="mt-8 border-t border-zinc-800 pt-6" aria-labelledby="progress-heading">
        <h2 id="progress-heading" className="text-xl font-semibold text-zinc-100">Progress</h2>
        <ProgressSection summary={summary} />
      </section>
    </section>
  );
}
