"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ProgressPostActionState = {
  ok: boolean;
  error?: string;
  postId?: string;
  submitId?: string;
};

const emptyToNull = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
const postSchema = (userId: string) => z.object({
  kind: z.enum(["pr", "milestone", "goal"]),
  lift_log_id: z.preprocess(emptyToNull, z.string().uuid("That lift reference is invalid.").nullable()),
  text: z.string().trim().max(500, "Post text must be 500 characters or fewer."),
  photo_path: z.preprocess(emptyToNull, z.string().nullable()),
  visibility: z.enum(["private", "followers", "public"]),
}).superRefine((value, context) => {
  if (!value.text && !value.photo_path && !value.lift_log_id) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Add a note, photo, or PR card before posting." });
  }
  if (value.photo_path && !value.photo_path.startsWith(`${userId}/`)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["photo_path"], message: "That photo is not valid for your account." });
  }
});

async function removeUploadedPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  photoPath: string,
) {
  if (photoPath.startsWith(`${userId}/`)) {
    await supabase.storage.from("post-photos").remove([photoPath]);
  }
}

export async function createProgressPost(
  _previousState: ProgressPostActionState,
  formData: FormData,
): Promise<ProgressPostActionState> {
  const submitId = crypto.randomUUID();
  const rawPhotoPath = typeof formData.get("photo_path") === "string" ? String(formData.get("photo_path")) : "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  let visibility = formData.get("visibility");
  if (visibility === null) {
    const { data: settings } = await supabase
      .from("profile_settings")
      .select("default_visibility")
      .eq("user_id", user.id)
      .maybeSingle();
    visibility = settings?.default_visibility ?? "private";
  }

  const parsed = postSchema(user.id).safeParse({
    kind: formData.get("kind"),
    lift_log_id: formData.get("lift_log_id"),
    text: typeof formData.get("text") === "string" ? formData.get("text") : "",
    photo_path: rawPhotoPath,
    visibility,
  });
  if (!parsed.success) {
    await removeUploadedPhoto(supabase, user.id, rawPhotoPath);
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the post and try again.", submitId };
  }

  if (parsed.data.lift_log_id) {
    const { data: lift, error: liftError } = await supabase
      .from("lift_logs")
      .select("id")
      .eq("id", parsed.data.lift_log_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (liftError || !lift) {
      await removeUploadedPhoto(supabase, user.id, parsed.data.photo_path ?? "");
      return { ok: false, error: "That lift does not belong to your account.", submitId };
    }
  }

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      kind: parsed.data.kind,
      lift_log_id: parsed.data.lift_log_id,
      text: parsed.data.text || null,
      photo_path: parsed.data.photo_path,
      visibility: parsed.data.visibility,
    })
    .select("id")
    .single();

  if (error || !post) {
    await removeUploadedPhoto(supabase, user.id, parsed.data.photo_path ?? "");
    return { ok: false, error: "Could not publish that post. Try again.", submitId };
  }

  revalidatePath("/feed");
  revalidatePath(`/p/${post.id}`);
  return { ok: true, postId: post.id, submitId };
}
