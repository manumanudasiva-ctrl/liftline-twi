import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Flame, Settings, Snowflake, Trophy } from "lucide-react";
import { ApproveRequestForm, DeclineForm, FollowButton } from "@/components/people/PeopleActions";
import PRList from "@/components/progress/PRList";
import { createClient } from "@/lib/supabase/server";
import { todayMadrid } from "@/lib/dates";
import { shiftDate } from "@/lib/streak";
import type { Database } from "@/lib/types/db";
import Avatar from "@/components/Avatar";
import Card from "@/components/ui/Card";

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


function goalLabel(goalType: string | null) {
  return goalType ? goalType.replace("_", " ") : "Goal";
}

type ProfileTab = "posts" | "checkins" | "prs";

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string | string[] }> }) {
  const { username } = await params;
  const query = await searchParams;
  const requestedTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const activeTab: ProfileTab = requestedTab === "checkins" || requestedTab === "prs" ? requestedTab : "posts";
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
    ? await supabase.rpc("get_checkin_dates", { p_user_id: summary.id, p_start: firstDay, p_end: today, p_include_rest: true })
    : { data: [] };
  const { data: headlineSeries } = summary.can_view_progress
    ? await supabase.rpc("get_progress_series", { p_user_id: summary.id })
    : { data: [] };
  const { data: streakRows } = summary.can_view_progress
    ? await supabase.rpc("get_checkin_streak", { p_user_id: summary.id })
    : { data: [] };
  const { data: profile } = await supabase.from("profiles").select("avatar_url").eq("id", summary.id).maybeSingle();
  const { data: profilePosts } = activeTab === "posts"
    ? await supabase.from("posts").select("id, kind, text, caption, visibility, created_at").eq("user_id", summary.id).order("created_at", { ascending: false }).limit(20)
    : { data: [] };
  const checkinDateRows = (checkinRows ?? []) as Database["public"]["Functions"]["get_checkin_dates"]["Returns"];
  const checkinStates = new Map(checkinDateRows.map((row) => [row.checkin_date, row.state]));
  const checkinDates = new Set(checkinDateRows.filter((row) => row.state === "done").map((row) => row.checkin_date));
  const progressSeries = (headlineSeries ?? []) as Database["public"]["Functions"]["get_progress_series"]["Returns"];
  const liftPoints = progressSeries.filter((point) => point.series === "lift");
  const prDays = new Set<string>();
  const bestByExercise = new Map<number, number>();
  for (const point of liftPoints) {
    if (point.exercise_id === null) continue;
    const value = Number(point.value);
    const previousBest = bestByExercise.get(point.exercise_id);
    if (previousBest === undefined || value > previousBest) {
      prDays.add(point.day);
      bestByExercise.set(point.exercise_id, value);
    }
  }
  const streak = streakRows?.[0]?.streak ?? 0;
  return (
    <section className="py-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className={`rounded-full ${summary.checked_in_today ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""}`} data-testid="avatar-ring">
            <div data-testid="profile-avatar"><Avatar name={summary.display_name} src={profile?.avatar_url} size={64} /></div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-primary">{summary.display_name}</h1>
              {summary.checked_in_today && <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-bold text-primary">Checked in today ✓</span>}
            </div>
            <p className="truncate text-sm text-muted">@{summary.username}</p>
          </div>
        </div>
        {summary.is_me && <Link className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-secondary hover:bg-surface hover:text-primary" href="/settings" aria-label="Settings"><Settings size={22} aria-hidden="true" /></Link>}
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

      {summary.bio && <p className="mt-6 whitespace-pre-wrap text-secondary">{summary.bio}</p>}

      <div className="mt-6 grid grid-cols-3 gap-2 text-center" data-testid="profile-stats">
        <Card className="rounded-xl px-2 py-4"><strong className="block text-lg text-primary">{summary.followers_count}</strong><span className="text-[11px] text-muted">followers</span></Card>
        <Card className="rounded-xl px-2 py-4"><strong className="block text-lg text-primary">{summary.following_count}</strong><span className="text-[11px] text-muted">following</span></Card>
        <Card className="rounded-xl px-2 py-4"><strong className="flex items-center justify-center gap-1 text-lg text-primary">{summary.can_view_progress ? streak : "—"}<Flame className={summary.can_view_progress ? "streak-flame text-warning" : "text-muted"} data-testid="streak-flame" size={16} aria-hidden="true" /></strong><span className="text-[11px] text-muted">streak</span></Card>
      </div>

      {summary.kg_hidden && <span className="mt-6 inline-flex rounded-full border border-border bg-surface-2 px-4 py-1 text-xs font-medium text-secondary">Kg hidden</span>}

      <nav className="mt-8 flex border-b border-border" aria-label="Profile content">
        <ProfileTabLink href={`/u/${summary.username}`} active={activeTab === "posts"}>Posts</ProfileTabLink>
        <ProfileTabLink href={`/u/${summary.username}?tab=checkins`} active={activeTab === "checkins"}>Check-ins</ProfileTabLink>
        <ProfileTabLink href={`/u/${summary.username}?tab=prs`} active={activeTab === "prs"}>PRs</ProfileTabLink>
      </nav>

      {summary.can_view_progress && activeTab === "checkins" && (
        <section className="mt-6 rounded-2xl border border-border bg-surface p-4" aria-labelledby="checkin-streak-heading">
          <div className="flex items-center justify-between gap-4">
            <h2 id="checkin-streak-heading" className="text-sm font-semibold text-primary">Last 8 weeks</h2>
            <span className="text-xs text-muted">{[...checkinDates].length}/56 days</span>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5" data-testid="checkin-calendar" aria-label="Check-in activity for the last 8 weeks">
            {Array.from({ length: 56 }, (_, index) => {
              const date = new Date(`${firstDay}T12:00:00Z`);
              date.setUTCDate(date.getUTCDate() + index);
              const dateValue = date.toISOString().slice(0, 10);
              const state = checkinStates.get(dateValue);
              const hasCheckin = state === "done";
              const isRest = state === "rest";
              const isHighlightDay = dateValue === today || prDays.has(dateValue);
              const description = hasCheckin ? "checked in" : isRest ? "frozen rest day" : "no check-in";
              return <span className={`flex aspect-square w-full items-center justify-center rounded-sm border ${hasCheckin ? isHighlightDay ? "border-accent bg-accent" : "border-accent/60 bg-accent/40" : isRest ? "border-calisthenics/60 bg-calisthenics/10 text-calisthenics" : "border-dashed border-secondary/30 bg-surface"}`} key={dateValue} title={`${dateValue}: ${description}`} aria-label={`${dateValue}: ${description}`}>{isRest && <Snowflake size={12} aria-hidden="true" />}</span>;
            })}
          </div>
        </section>
      )}

      {summary.can_view_progress && summary.goal_text && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-secondary">{goalLabel(summary.goal_type)}</span>
            {summary.target_date && <time className="text-xs text-muted" dateTime={summary.target_date}>{summary.target_date}</time>}
          </div>
          <p className="mt-2 text-lg font-medium text-primary">{summary.goal_text}</p>
        </div>
      )}

      {activeTab === "posts" && <section className="divide-y divide-border" aria-label="Posts">{(profilePosts ?? []).length === 0 ? <p className="py-8 text-center text-sm text-muted">No visible posts yet.</p> : (profilePosts ?? []).map((post) => <Link className="flex min-h-20 items-center gap-3 py-4" href={`/p/${post.id}`} key={post.id}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-accent"><Trophy size={18} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-primary">{post.text || post.caption || post.kind.replace("_", " ")}</span><span className="mt-1 block text-xs capitalize text-muted">{post.created_at.slice(0, 10)} · {post.visibility}</span></span></Link>)}</section>}
      {activeTab === "checkins" && !summary.can_view_progress && <p className="py-8 text-center text-sm text-muted">Check-ins are private.</p>}
      {activeTab === "prs" && <div className="mt-6">{summary.can_view_progress ? <PRList data={progressSeries} /> : <p className="py-8 text-center text-sm text-muted">Personal records are private.</p>}</div>}
    </section>
  );
}

function ProfileTabLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return <Link className={`relative inline-flex min-h-11 items-center px-4 text-sm font-semibold transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full ${active ? "text-primary after:bg-accent" : "text-muted after:bg-transparent hover:text-primary"}`} href={href} aria-current={active ? "page" : undefined}>{children}</Link>;
}
