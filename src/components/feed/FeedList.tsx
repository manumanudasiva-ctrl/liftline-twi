"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PostCard from "@/components/feed/PostCard";
import { loadMoreFeed, type FeedActionState } from "@/app/(app)/feed/actions";
import type { FeedCommenters, FeedPost } from "@/components/feed/types";
import type { CommentTag } from "@/components/feed/TagChip";

const initialState: FeedActionState = { ok: false, posts: [], checkinUrls: {} };

export default function FeedList({ initialPosts, initialCheckinUrls, initialCommentTags, initialTagCommenters }: { initialPosts: FeedPost[]; initialCheckinUrls: Record<string, string>; initialCommentTags: Record<string, CommentTag[]>; initialTagCommenters: FeedCommenters }) {
  const [posts, setPosts] = useState(initialPosts);
  const [checkinUrls, setCheckinUrls] = useState(initialCheckinUrls);
  const [commentTags, setCommentTags] = useState(initialCommentTags);
  const [tagCommenters, setTagCommenters] = useState<FeedCommenters>(initialTagCommenters);
  const [hasMore, setHasMore] = useState(initialPosts.length >= 20);
  const [state, action, pending] = useActionState(loadMoreFeed, initialState);
  const handledId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!state.submitId || handledId.current === state.submitId) return;
    handledId.current = state.submitId;
    if (state.ok) {
      setPosts((current) => {
        const existing = new Set(current.map((post) => post.post_id));
        return [...current, ...state.posts.filter((post) => !existing.has(post.post_id))];
      });
      setHasMore(state.posts.length === 20);
      setCheckinUrls((current) => ({ ...current, ...state.checkinUrls }));
      setCommentTags((current) => ({ ...current, ...(state.commentTags ?? {}) }));
      setTagCommenters((current) => ({ ...current, ...(state.tagCommenters ?? {}) }));
    }
  }, [state]);

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-10 text-center">
        <p className="text-zinc-300">Your feed is quiet.</p>
        <Link className="mt-3 inline-block font-semibold text-lime-400 hover:text-lime-300" href="/people">Find training partners →</Link>
      </div>
    );
  }

  const before = posts[posts.length - 1]?.created_at;

  return (
    <div className="space-y-4">
      {posts.map((post) => <PostCard key={post.post_id} post={post} checkinUrl={post.checkin_photo_path ? checkinUrls[post.checkin_photo_path] : undefined} commentTags={commentTags[post.post_id]} tagCommenters={tagCommenters[post.post_id]} />)}
      {state.error && <p className="text-sm text-red-300" role="alert">{state.error}</p>}
      {hasMore && before && (
        <form action={action}>
          <input type="hidden" name="before" value={before} />
          <button className="min-h-11 w-full rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 hover:border-lime-400 hover:text-lime-400 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={pending}>
            {pending ? "Loading…" : "Load more"}
          </button>
        </form>
      )}
    </div>
  );
}
