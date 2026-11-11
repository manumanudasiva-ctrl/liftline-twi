"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PostCard from "@/components/feed/PostCard";
import { loadMoreFeed, type FeedActionState } from "@/app/(app)/feed/actions";
import type { FeedAvatars, FeedCommenters, FeedPost } from "@/components/feed/types";
import type { CommentTag } from "@/components/feed/TagChip";
import Button from "@/components/ui/Button";

const initialState: FeedActionState = { ok: false, posts: [], checkinUrls: {}, avatars: {} };

export default function FeedList({ initialPosts, initialCheckinUrls, initialPostUrls, initialAvatars, initialCommentTags, initialTagCommenters }: { initialPosts: FeedPost[]; initialCheckinUrls: Record<string, string>; initialPostUrls: Record<string, string>; initialAvatars: FeedAvatars; initialCommentTags: Record<string, CommentTag[]>; initialTagCommenters: FeedCommenters }) {
  const [posts, setPosts] = useState(initialPosts);
  const [checkinUrls, setCheckinUrls] = useState(initialCheckinUrls);
  const [postUrls, setPostUrls] = useState(initialPostUrls);
  const [avatars, setAvatars] = useState(initialAvatars);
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
      setPostUrls((current) => ({ ...current, ...(state.postUrls ?? {}) }));
      setAvatars((current) => ({ ...current, ...state.avatars }));
      setCommentTags((current) => ({ ...current, ...(state.commentTags ?? {}) }));
      setTagCommenters((current) => ({ ...current, ...(state.tagCommenters ?? {}) }));
    }
  }, [state]);

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center">
        <p className="text-secondary">Your feed is quiet.</p>
        <Link className="mt-4 inline-block font-semibold text-primary hover:text-secondary" href="/people">Find training partners →</Link>
      </div>
    );
  }

  const before = posts[posts.length - 1]?.created_at;

  return (
    <div className="space-y-4">
      {posts.map((post) => <PostCard key={post.post_id} post={post} avatarUrl={avatars[post.author_id]} checkinUrl={post.checkin_photo_path ? checkinUrls[post.checkin_photo_path] : undefined} postPhotoUrl={post.photo_path ? postUrls[post.photo_path] : undefined} commentTags={commentTags[post.post_id]} tagCommenters={tagCommenters[post.post_id]} />)}
      {state.error && <p className="text-sm text-warning" role="alert">{state.error}</p>}
      {hasMore && before && (
        <form action={action}>
          <input type="hidden" name="before" value={before} />
          <Button className="w-full" variant="secondary" type="submit" disabled={pending}>
            {pending ? "Loading…" : "Load more"}
          </Button>
        </form>
      )}
    </div>
  );
}
