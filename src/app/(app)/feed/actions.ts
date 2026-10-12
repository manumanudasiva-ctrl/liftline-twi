"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/components/feed/types";
import { signCheckinUrls } from "@/lib/storage";
import type { CommentTag } from "@/components/feed/TagChip";

export type FeedActionState = {
  ok: boolean;
  posts: FeedPost[];
  checkinUrls: Record<string, string>;
  commentTags?: Record<string, CommentTag[]>;
  error?: string;
  submitId?: string;
};

const beforeSchema = z.string().datetime({ offset: true });

export async function loadMoreFeed(_previousState: FeedActionState, formData: FormData): Promise<FeedActionState> {
  const submitId = crypto.randomUUID();
  const parsed = beforeSchema.safeParse(formData.get("before"));
  if (!parsed.success) return { ok: false, posts: [], checkinUrls: {}, error: "Could not load more posts.", submitId };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_feed", { p_before: parsed.data, p_limit: 20 });
  if (error) return { ok: false, posts: [], checkinUrls: {}, error: "Could not load more posts. Try again.", submitId };

  const posts = (data ?? []) as FeedPost[];
  const checkinUrls = await signCheckinUrls(posts.map((post) => post.checkin_photo_path ?? ""));
  const postIds = posts.map((post) => post.post_id);
  const { data: comments } = postIds.length
    ? await supabase.from("comments").select("post_id, tag").in("post_id", postIds)
    : { data: [] };
  const commentTags = (comments ?? []).reduce<Record<string, CommentTag[]>>((accumulator, comment) => {
    const tags = accumulator[comment.post_id] ?? [];
    if (!tags.includes(comment.tag)) tags.push(comment.tag);
    accumulator[comment.post_id] = tags;
    return accumulator;
  }, {});
  return { ok: true, posts, checkinUrls, commentTags, submitId };
}
