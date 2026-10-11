import Link from "next/link";
import FeedList from "@/components/feed/FeedList";
import type { FeedPost } from "@/components/feed/types";
import { createClient } from "@/lib/supabase/server";
import { signCheckinUrls } from "@/lib/storage";
import type { CommentTag } from "@/components/feed/TagChip";

export default async function FeedPage() {
  const supabase = await createClient();
  const { data: posts, error } = await supabase.rpc("get_feed", { p_before: new Date().toISOString(), p_limit: 20 });
  const feedPosts = (posts ?? []) as FeedPost[];
  const checkinUrls = await signCheckinUrls(feedPosts.map((post) => post.checkin_photo_path ?? ""));
  const postIds = feedPosts.map((post) => post.post_id);
  const { data: comments } = postIds.length
    ? await supabase.from("comments").select("post_id, tag").in("post_id", postIds)
    : { data: [] };
  const commentTags = (comments ?? []).reduce<Record<string, CommentTag[]>>((accumulator, comment) => {
    const tags = accumulator[comment.post_id] ?? [];
    if (!tags.includes(comment.tag)) tags.push(comment.tag);
    accumulator[comment.post_id] = tags;
    return accumulator;
  }, {});

  return (
    <section className="py-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">Today</p>
          <h1 className="mt-1 text-3xl font-black tracking-[-0.04em] text-zinc-100">Your circle</h1>
        </div>
        <Link className="min-h-11 rounded-xl border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-300 hover:border-lime-400 hover:text-lime-400" href="/people">
          People
        </Link>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">Could not load your feed. Try again.</p>
      ) : (
        <FeedList initialPosts={feedPosts} initialCheckinUrls={checkinUrls} initialCommentTags={commentTags} />
      )}
    </section>
  );
}
