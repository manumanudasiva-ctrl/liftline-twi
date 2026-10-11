"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type ProfileFormState = {
  error?: string;
  field?: string;
};

const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Use 3–20 lowercase letters, numbers, or underscores."),
  display_name: z.string().trim().min(1, "Display name is required.").max(40, "Display name is too long."),
  bio: z.string().trim().max(280, "Bio must be 280 characters or fewer."),
  goal_type: z.enum(["strength", "hypertrophy", "fat_loss", "recomp", "general"]),
  goal_text: z.string().trim().min(1, "Add a goal so your progress has direction.").max(200, "Goal is too long."),
  target_bodyweight_kg: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().min(30, "Target bodyweight must be at least 30 kg.").max(300, "Target bodyweight must be at most 300 kg.").nullable(),
  ),
  target_date: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.").nullable(),
  ),
  default_visibility: z.enum(["private", "followers"]),
  hide_absolute_kg: z.boolean(),
  mode: z.enum(["onboarding", "settings"]),
});

function validationState(error: z.ZodError) {
  const issue = error.issues[0];
  return {
    error: issue?.message ?? "Check the form and try again.",
    field: issue?.path[0]?.toString(),
  } satisfies ProfileFormState;
}

export async function saveProfile(
  _previousState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const parsed = profileSchema.safeParse({
    username: formData.get("username"),
    display_name: formData.get("display_name"),
    bio: formData.get("bio") ?? "",
    goal_type: formData.get("goal_type"),
    goal_text: formData.get("goal_text"),
    target_bodyweight_kg: formData.get("target_bodyweight_kg"),
    target_date: formData.get("target_date"),
    default_visibility: formData.get("default_visibility"),
    hide_absolute_kg: formData.get("hide_absolute_kg") === "on",
    mode: formData.get("mode"),
  });

  if (!parsed.success) {
    return validationState(parsed.error);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Your session has expired. Sign in again." };
  }

  const values = parsed.data;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .update({
      username: values.username,
      display_name: values.display_name,
      bio: values.bio,
      onboarded: true,
    })
    .eq("id", user.id)
    .select("username")
    .single();

  if (profileError) {
    if (profileError.code === "23505") {
      return { error: "Username taken", field: "username" };
    }
    return { error: "Could not save your profile. Try again." };
  }

  const { error: settingsError } = await supabase
    .from("profile_settings")
    .update({
      goal_type: values.goal_type,
      goal_text: values.goal_text,
      target_bodyweight_kg: values.target_bodyweight_kg,
      target_date: values.target_date,
      default_visibility: values.default_visibility,
      hide_absolute_kg: values.hide_absolute_kg,
    })
    .eq("user_id", user.id);

  if (settingsError) {
    return { error: "Could not save your goals and privacy settings. Try again." };
  }

  revalidatePath("/settings");
  revalidatePath(`/u/${profile.username}`);

  if (values.mode === "settings") {
    redirect("/settings");
  }

  redirect(`/u/${profile.username}`);
}
