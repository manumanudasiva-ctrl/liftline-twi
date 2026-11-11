"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/components/feed/types";
import { signCheckinUrls, signPostUrls } from "@/lib/storage";
import { getFeedCommentData } from "@/lib/feed-comments";
import type { FeedAvatars } from "@/components/feed/types";

export type FeedActionState = {
  ok: boolean;
  posts: FeedPost[];
  checkinUrls: Record<string, string>;
  postUrls?: Record<string, string>;
  avatars: FeedAvatars;
  commentTags?: Awaited<ReturnType<typeof getFeedCommentData>>["commentTags"];
  tagCommenters?: Awaited<ReturnType<typeof getFeedCommentData>>["tagCommenters"];
  error?: string;
  submitId?: string;
};

const beforeSchema = z.string().datetime({ offset: true });

export async function loadMoreFeed(_previousState: FeedActionState, formData: FormData): Promise<FeedActionState> {
  const submitId = crypto.randomUUID();
  const parsed = beforeSchema.safeParse(formData.get("before"));
  if (!parsed.success) return { ok: false, posts: [], checkinUrls: {}, avatars: {}, error: "Could not load more posts.", submitId };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_feed", { p_before: parsed.data, p_limit: 20 });
  if (error) return { ok: false, posts: [], checkinUrls: {}, avatars: {}, error: "Could not load more posts. Try again.", submitId };

  const posts = ((data ?? []) as FeedPost[]).filter((post) => post.kind !== "checkin");
  const checkinUrls = await signCheckinUrls(posts.map((post) => post.checkin_photo_path ?? ""));
  const postUrls = await signPostUrls(posts.map((post) => post.photo_path ?? ""));
  const authorIds = [...new Set(posts.map((post) => post.author_id))];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, avatar_url").in("id", authorIds)
    : { data: [] };
  const avatars = Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.avatar_url]));
  const commentData = await getFeedCommentData(supabase, posts.map((post) => post.post_id));
  return { ok: true, posts, checkinUrls, postUrls, avatars, ...commentData, submitId };
}
