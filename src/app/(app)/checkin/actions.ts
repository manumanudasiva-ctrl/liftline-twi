"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type CheckinActionState = {
  ok: boolean;
  error?: string;
  submitId?: string;
};

const visibilitySchema = z.enum(["private", "followers", "public"]);
function checkinSchema(userId: string) {
  return z.object({
    photo_path: z.string().trim().min(1, "Choose a photo first.").refine((value) => value.startsWith(`${userId}/`), "That photo is not valid for your account."),
    caption: z.string().trim().max(280, "Caption must be 280 characters or fewer."),
    visibility: visibilitySchema,
  });
}

async function removeUploadedPhoto(supabase: Awaited<ReturnType<typeof createClient>>, photoPath: string) {
  if (photoPath) await supabase.storage.from("checkins").remove([photoPath]);
}

export async function createCheckin(_previousState: CheckinActionState, formData: FormData): Promise<CheckinActionState> {
  const submitId = crypto.randomUUID();
  const photoPath = typeof formData.get("photo_path") === "string" ? String(formData.get("photo_path")) : "";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    await removeUploadedPhoto(supabase, photoPath);
    return { ok: false, error: "Your session has expired. Sign in again.", submitId };
  }

  const parsed = checkinSchema(user.id).safeParse({
    photo_path: photoPath,
    caption: typeof formData.get("caption") === "string" ? formData.get("caption") : "",
    visibility: formData.get("visibility") ?? "private",
  });

  if (!parsed.success) {
    await removeUploadedPhoto(supabase, photoPath);
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the photo details and try again.", submitId };
  }

  const { data: checkin, error: checkinError } = await supabase
    .from("checkins")
    .insert({ photo_path: parsed.data.photo_path, visibility: parsed.data.visibility })
    .select("id")
    .single();

  if (checkinError || !checkin) {
    await removeUploadedPhoto(supabase, parsed.data.photo_path);
    if (checkinError?.code === "23505") {
      return { ok: false, error: "Already checked in today", submitId };
    }
    return { ok: false, error: "Could not save your check-in. Try again.", submitId };
  }

  const { error: postError } = await supabase.from("posts").insert({
    kind: "checkin",
    checkin_id: checkin.id,
    caption: parsed.data.caption || null,
    visibility: parsed.data.visibility,
  });

  if (postError) {
    await supabase.from("checkins").delete().eq("id", checkin.id).eq("user_id", user.id);
    await removeUploadedPhoto(supabase, parsed.data.photo_path);
    return { ok: false, error: "Your photo was uploaded but the check-in could not be shared. Try again.", submitId };
  }

  revalidatePath("/checkin");
  revalidatePath("/feed");
  revalidatePath("/u/[username]", "page");
  return { ok: true, submitId };
}
