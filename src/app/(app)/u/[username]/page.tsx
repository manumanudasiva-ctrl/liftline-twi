import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApproveRequestForm, DeclineForm, FollowButton } from "@/components/people/PeopleActions";
import ProgressSection from "@/components/progress/ProgressSection";
import { createClient } from "@/lib/supabase/server";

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

  return (
    <section className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-lime-400 text-xl font-bold text-zinc-950" aria-label={`${summary.display_name} initials`}>
            {initials(summary.display_name)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-100">{summary.display_name}</h1>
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

      {summary.can_view_progress && summary.goal_text && (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime-400">{goalLabel(summary.goal_type)}</p>
            {summary.target_date && <time className="text-xs text-zinc-500" dateTime={summary.target_date}>{summary.target_date}</time>}
          </div>
          <p className="mt-2 text-lg font-medium text-zinc-100">{summary.goal_text}</p>
        </div>
      )}

      <section id="progress" className="mt-8 border-t border-zinc-800 pt-6" aria-labelledby="progress-heading">
        <h2 id="progress-heading" className="text-xl font-semibold text-zinc-100">Progress</h2>
        <ProgressSection summary={summary} />
      </section>
    </section>
  );
}
