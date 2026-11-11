import Link from "next/link";
import { Lock, MessageCircle } from "lucide-react";
import type { FeedCommenters, FeedPost } from "@/components/feed/types";
import { formatMadridDate, formatMadridDateTime } from "@/lib/dates";
import TagChip, { type CommentTag } from "@/components/feed/TagChip";
import Card from "@/components/ui/Card";
import Avatar from "@/components/Avatar";
import CategoryChip from "@/components/log/CategoryChip";
import { formatLogDetails, isLogCategory } from "@/lib/log-categories";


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

function postBody(post: FeedPost): string | null {
  if (post.kind === "lift" || post.kind === "pr") {
    if (!post.category && !post.exercise_name) return null;
    const category = isLogCategory(post.category) ? post.category : "weightlifting";
    const label = post.exercise_name ?? "Training";
    const details = formatLogDetails({ category, sets: post.sets, reps: post.reps, weightKg: post.weight_kg, e1rmKg: post.e1rm_kg, durationMinutes: post.duration_minutes, distanceKm: post.distance_km, weightHidden: post.kg_hidden });
    const progress = category === "weightlifting" && post.kg_hidden ? ` · ${percent(post.progress_pct)} e1RM since start` : "";
    return `${label} · ${details}${progress}`;
  }

  if (post.kind === "bodyweight") {
    if (post.bodyweight_kg !== null) {
      return `${post.bodyweight_kg} kg (${percent(post.bodyweight_change_pct)} since start)`;
    }

    return `${percent(post.bodyweight_change_pct)} since start`;
  }

  return null;
}

export default function PostCard({ post, avatarUrl, checkinUrl, postPhotoUrl, commentTags = [], tagCommenters = [] }: { post: FeedPost; avatarUrl?: string | null; checkinUrl?: string; postPhotoUrl?: string; commentTags?: CommentTag[]; tagCommenters?: FeedCommenters[string] }) {
  const isLift = post.kind === "lift" || post.kind === "pr";
  const category = isLift && isLogCategory(post.category) ? post.category : null;
  const detail = postBody(post);
  const progressLabel = post.kind === "pr" ? "New PR" : post.kind === "milestone" ? "Milestone" : post.kind === "goal" ? "Goal" : null;

  return (
    <Card as="article" className="press-scale">
      <div className="flex items-center gap-4">
        <Avatar name={post.display_name} src={avatarUrl} />
        <div className="min-w-0 flex-1">
          <Link className="block truncate font-semibold text-primary hover:text-secondary" href={`/u/${post.username}`}>
            {post.display_name}
          </Link>
          <time className="text-xs text-muted" dateTime={post.created_at} title={`${formatMadridDateTime(post.created_at)} Madrid`} suppressHydrationWarning>
            {relativeTime(post.created_at)}
          </time>
        </div>
        {post.is_me && post.visibility === "private" && <Lock className="text-muted" size={16} aria-label="Private post" />}
      </div>

      {progressLabel && <div className="mt-4 inline-flex rounded-full bg-accent px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-bg">{progressLabel}</div>}
      {category && <div className="mt-4"><CategoryChip category={category} /></div>}
      {postPhotoUrl && <img className="mt-4 aspect-[4/3] w-full rounded-2xl object-cover" src={postPhotoUrl} alt={`${post.display_name}'s progress post`} />}
      {(checkinUrl || post.checkin_date) && (
        <>
          {checkinUrl && <img className="mt-4 aspect-square w-full rounded-2xl object-cover" src={checkinUrl} alt={`${post.display_name}'s workout proof`} />}
          {post.checkin_date && checkinUrl && (
            <span className="mt-4 inline-flex rounded-full border border-border bg-surface-2 px-4 py-1 text-xs font-bold text-primary" title="Workout proof from this date">
              ✓ Proof · {formatMadridDate(post.checkin_date)}
            </span>
          )}
        </>
      )}
      {detail && <p className="mt-4 text-xl font-bold tracking-tight text-primary">{detail}</p>}
      {category && (category === "weightlifting" || category === "calisthenics") && post.kg_hidden && <p className="mt-1 text-xs text-muted">Absolute kg is hidden for this athlete.</p>}
      {(post.text || post.caption) && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-secondary">{post.text ?? post.caption}</p>}

      {commentTags.length > 0 && (
        <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex min-w-0 items-center" data-testid="tag-avatars" aria-label={`${tagCommenters.length} people left feedback tags`}>
            {tagCommenters.slice(0, 3).map((commenter, index) => (
              <Link
                className={`rounded-full ${index > 0 ? "-ml-2" : ""}`}
                href={`/u/${commenter.username}`}
                key={commenter.id}
                title={commenter.display_name}
                aria-label={commenter.display_name}
              >
                <Avatar name={commenter.display_name} src={commenter.avatar_url} size={28} className="border-2 text-secondary" />
              </Link>
            ))}
            {tagCommenters.length > 3 && <span className="-ml-2 flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-border bg-border px-1 text-[10px] font-semibold text-primary">+{tagCommenters.length - 3}</span>}
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">{commentTags.map((tag) => <TagChip key={tag} tag={tag} />)}</div>
        </div>
      )}

      <div className="mt-4 border-t border-border pt-4">
        <Link className="text-sm font-medium text-secondary hover:text-secondary" href={`/p/${post.post_id}`}>
          <MessageCircle className="mr-2 inline" size={15} aria-hidden="true" />{post.comment_count} · Reply with feedback
        </Link>
      </div>
    </Card>
  );
}
