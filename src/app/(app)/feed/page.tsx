import Link from "next/link";
import { Bell, UserPlus } from "lucide-react";
import FeedList from "@/components/feed/FeedList";
import TodayCheckins from "@/components/feed/TodayCheckins";
import type { FeedPost } from "@/components/feed/types";
import { createClient } from "@/lib/supabase/server";
import { signCheckinUrls, signPostUrls } from "@/lib/storage";
import { getFeedCommentData } from "@/lib/feed-comments";
import type { Database } from "@/lib/types/db";

export default async function FeedPage() {
  const supabase = await createClient();
  const [{ data: posts, error }, { data: todayCheckins }, { data: streak }] = await Promise.all([
    supabase.rpc("get_feed", { p_before: new Date().toISOString(), p_limit: 20 }),
    supabase.rpc("get_today_checkins"),
    supabase.rpc("get_checkin_streak"),
  ]);
  const feedPosts = ((posts ?? []) as FeedPost[]).filter((post) => post.kind !== "checkin");
  const checkinsToday = (todayCheckins ?? []) as Database["public"]["Functions"]["get_today_checkins"]["Returns"];
  const authorIds = [...new Set(feedPosts.map((post) => post.author_id))];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, avatar_url").in("id", authorIds)
    : { data: [] };
  const avatars = Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.avatar_url]));
  const checkinUrls = await signCheckinUrls(feedPosts.map((post) => post.checkin_photo_path ?? ""));
  const postUrls = await signPostUrls(feedPosts.map((post) => post.photo_path ?? ""));
  const todayCheckinUrls = await signCheckinUrls(checkinsToday.map((checkin) => checkin.photo_path));
  const { commentTags, tagCommenters } = await getFeedCommentData(supabase, feedPosts.map((post) => post.post_id));

  return (
    <section className="py-4">
      <header className="mb-4 flex min-h-11 items-center justify-between gap-4">
        <Link className="text-2xl font-semibold tracking-[-0.05em] text-primary" href="/feed">LiftLine</Link>
        <div className="flex items-center gap-1">
          <Link className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-secondary hover:bg-surface hover:text-primary" href="/people" aria-label="Find people"><UserPlus size={22} aria-hidden="true" /></Link>
          <Link className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-secondary hover:bg-surface hover:text-primary" href="/activity" aria-label="Activity"><Bell size={22} aria-hidden="true" /></Link>
        </div>
      </header>

      <TodayCheckins checkins={checkinsToday} urls={todayCheckinUrls} streak={streak?.[0]?.streak ?? 0} todayState={streak?.[0]?.today_state ?? "open"} frozenDays={streak?.[0]?.frozen_days ?? 0} />

      {error ? (
        <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">Could not load your feed. Try again.</p>
      ) : (
        <FeedList initialPosts={feedPosts} initialCheckinUrls={checkinUrls} initialPostUrls={postUrls} initialAvatars={avatars} initialCommentTags={commentTags} initialTagCommenters={tagCommenters} />
      )}
    </section>
  );
}
