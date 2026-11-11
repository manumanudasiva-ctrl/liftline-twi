import Link from "next/link";
import FeedList from "@/components/feed/FeedList";
import ProgressPostComposer from "@/components/feed/ProgressPostComposer";
import TodayCheckins from "@/components/feed/TodayCheckins";
import type { FeedPost } from "@/components/feed/types";
import { createClient } from "@/lib/supabase/server";
import { signCheckinUrls, signPostUrls } from "@/lib/storage";
import { getFeedCommentData } from "@/lib/feed-comments";
import type { Database } from "@/lib/types/db";

export default async function FeedPage() {
  const supabase = await createClient();
  const [{ data: posts, error }, { data: todayCheckins }, { data: streak }, { data: settings }] = await Promise.all([
    supabase.rpc("get_feed", { p_before: new Date().toISOString(), p_limit: 20 }),
    supabase.rpc("get_today_checkins"),
    supabase.rpc("get_my_checkin_streak"),
    supabase.from("profile_settings").select("default_visibility").maybeSingle(),
  ]);
  const feedPosts = (posts ?? []) as FeedPost[];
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
    <section className="py-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Today</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-primary">Your circle</h1>
        </div>
        <div className="flex gap-2">
          <Link className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 py-2 text-sm font-medium text-bg hover:brightness-95" href="/plan">Plan</Link>
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-border px-3 py-2 text-sm font-medium text-secondary hover:border-secondary hover:text-primary" href="/people">People</Link>
        </div>
      </div>

      <TodayCheckins checkins={checkinsToday} urls={todayCheckinUrls} streak={streak ?? 0} />
      <div className="mb-6"><ProgressPostComposer defaultVisibility={settings?.default_visibility ?? "private"} /></div>

      {error ? (
        <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">Could not load your feed. Try again.</p>
      ) : (
        <FeedList initialPosts={feedPosts} initialCheckinUrls={checkinUrls} initialPostUrls={postUrls} initialAvatars={avatars} initialCommentTags={commentTags} initialTagCommenters={tagCommenters} />
      )}
    </section>
  );
}
