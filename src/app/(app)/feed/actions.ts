"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/components/feed/types";

export type FeedActionState = {
  ok: boolean;
  posts: FeedPost[];
  error?: string;
  submitId?: string;
};

const beforeSchema = z.string().datetime({ offset: true });

export async function loadMoreFeed(_previousState: FeedActionState, formData: FormData): Promise<FeedActionState> {
  const submitId = crypto.randomUUID();
  const parsed = beforeSchema.safeParse(formData.get("before"));
  if (!parsed.success) return { ok: false, posts: [], error: "Could not load more posts.", submitId };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_feed", { p_before: parsed.data, p_limit: 20 });
  if (error) return { ok: false, posts: [], error: "Could not load more posts. Try again.", submitId };

  return { ok: true, posts: data ?? [], submitId };
}
