import "server-only";

import type { CommentTag } from "@/components/feed/TagChip";
import type { Database } from "@/lib/types/db";
import type { createClient } from "@/lib/supabase/server";

export type CommenterProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "username" | "display_name" | "avatar_url">;

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export async function getFeedCommentData(supabase: ServerSupabase, postIds: string[]) {
  if (postIds.length === 0) {
    return {
      commentTags: {} as Record<string, CommentTag[]>,
      tagCommenters: {} as Record<string, CommenterProfile[]>,
    };
  }

  const { data: comments } = await supabase.from("comments").select("post_id, tag, author_id").in("post_id", postIds);
  const commentRows = comments ?? [];
  const authorIds = [...new Set(commentRows.map((comment) => comment.author_id))];
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", authorIds)
    : { data: [] };
  const authorsById = new Map((authors ?? []).map((author) => [author.id, author]));
  const commentTags: Record<string, CommentTag[]> = {};
  const tagCommenters: Record<string, CommenterProfile[]> = {};

  for (const comment of commentRows) {
    const tags = commentTags[comment.post_id] ?? [];
    if (!tags.includes(comment.tag)) tags.push(comment.tag);
    commentTags[comment.post_id] = tags;

    const author = authorsById.get(comment.author_id);
    if (!author) continue;
    const commenters = tagCommenters[comment.post_id] ?? [];
    if (!commenters.some((commenter) => commenter.id === author.id)) commenters.push(author);
    tagCommenters[comment.post_id] = commenters;
  }

  return { commentTags, tagCommenters };
}
