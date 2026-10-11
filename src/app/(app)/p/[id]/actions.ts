"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type CommentActionState = {
  ok: boolean;
  error?: string;
  submitId?: string;
};

const tagSchema = z.enum(["form_tip", "encouragement", "nutrition_idea"], { errorMap: () => ({ message: "Pick a tag: form tip, encouragement, or nutrition idea." }) });
const commentSchema = z.object({
  post_id: z.string().uuid("That post is not valid."),
  tag: tagSchema,
  body: z.string().trim().min(1, "Write a comment first.").max(500, "Comments must be 500 characters or fewer."),
});
const deleteSchema = z.object({ comment_id: z.string().uuid("That comment is not valid."), post_id: z.string().uuid("That post is not valid.") });

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function addComment(_previousState: CommentActionState, formData: FormData): Promise<CommentActionState> {
  const submitId = crypto.randomUUID();
  const parsed = commentSchema.safeParse({ post_id: formData.get("post_id"), tag: formData.get("tag"), body: formData.get("body") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your comment.", submitId };

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { error } = await supabase.from("comments").insert({ post_id: parsed.data.post_id, tag: parsed.data.tag, body: parsed.data.body });
  if (error) return { ok: false, error: "Could not add your comment. You may not have access to this post.", submitId };

  revalidatePath(`/p/${parsed.data.post_id}`);
  revalidatePath("/feed");
  return { ok: true, submitId };
}

export async function deleteComment(_previousState: CommentActionState, formData: FormData): Promise<CommentActionState> {
  const submitId = crypto.randomUUID();
  const parsed = deleteSchema.safeParse({ comment_id: formData.get("comment_id"), post_id: formData.get("post_id") });
  if (!parsed.success) return { ok: false, error: "That comment is not valid.", submitId };

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { error } = await supabase.from("comments").delete().eq("id", parsed.data.comment_id);
  if (error) return { ok: false, error: "Could not delete this comment.", submitId };

  revalidatePath(`/p/${parsed.data.post_id}`);
  revalidatePath("/feed");
  return { ok: true, submitId };
}
