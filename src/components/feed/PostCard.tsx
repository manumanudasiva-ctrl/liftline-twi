import Link from "next/link";
import type { FeedPost } from "@/components/feed/types";
import { formatMadridDate } from "@/lib/dates";

function initials(displayName: string) {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "L";
}

function relativeTime(value: string) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];

  for (const [unit, divisor] of units) {
    if (Math.abs(seconds) >= divisor) return formatter.format(Math.round(seconds / divisor), unit);
  }

  return "just now";
}

function percent(value: number | null) {
  if (value === null) return "Progress unavailable";
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function postBody(post: FeedPost) {
  if (post.kind === "lift" || post.kind === "pr") {
    const liftLabel = post.exercise_name ?? "Lift";
    if (post.weight_kg !== null && post.e1rm_kg !== null) {
      return `${liftLabel} · ${post.sets}×${post.reps} @ ${post.weight_kg} kg · e1RM ${post.e1rm_kg} kg`;
    }

    return `${liftLabel} · ${post.sets}×${post.reps} · ${percent(post.progress_pct)} e1RM since start`;
  }

  if (post.kind === "bodyweight") {
    if (post.bodyweight_kg !== null) {
      return `${post.bodyweight_kg} kg (${percent(post.bodyweight_change_pct)} since start)`;
    }

    return `${percent(post.bodyweight_change_pct)} since start`;
  }

  return "Gym check-in";
}

export default function PostCard({ post, checkinUrl }: { post: FeedPost; checkinUrl?: string }) {
  const isLift = post.kind === "lift" || post.kind === "pr";

  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime-400 text-sm font-bold text-zinc-950" aria-label={`${post.display_name} initials`}>
          {initials(post.display_name)}
        </div>
        <div className="min-w-0 flex-1">
          <Link className="block truncate font-semibold text-zinc-100 hover:text-lime-400" href={`/u/${post.username}`}>
            {post.display_name}
          </Link>
          <time className="text-xs text-zinc-500" dateTime={post.created_at} suppressHydrationWarning>
            {relativeTime(post.created_at)}
          </time>
        </div>
        {post.is_me && post.visibility === "private" && <span className="text-sm text-zinc-500" title="Private post" aria-label="Private post">🔒</span>}
      </div>

      {post.kind === "pr" && <div className="mt-4 rounded-xl bg-lime-400 px-3 py-2 text-sm font-bold text-zinc-950">🏆 PR</div>}
      {post.kind === "checkin" && (
        <>
          {checkinUrl && <img className="mt-4 aspect-square w-full rounded-2xl object-cover" src={checkinUrl} alt={`${post.display_name}'s gym check-in`} />}
          {post.checkin_date && (
            <span className="mt-4 inline-flex rounded-full bg-lime-400 px-3 py-1 text-xs font-bold text-zinc-950" title="Captured in-app on this date, one per day">
              ✓ Same-day check-in · {formatMadridDate(post.checkin_date)}
            </span>
          )}
        </>
      )}
      <p className={`${post.kind === "pr" ? "mt-3" : "mt-4"} text-lg font-semibold text-zinc-100`}>
        {postBody(post)}
      </p>
      {isLift && post.kg_hidden && <p className="mt-1 text-xs text-zinc-500">Absolute kg is hidden for this athlete.</p>}
      {post.caption && <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-300">{post.caption}</p>}

      <div className="mt-4 border-t border-zinc-800 pt-3">
        <Link className="text-sm font-medium text-zinc-400 hover:text-lime-400" href={`/p/${post.post_id}`}>
          💬 {post.comment_count} · Give feedback
        </Link>
      </div>
    </article>
  );
}
