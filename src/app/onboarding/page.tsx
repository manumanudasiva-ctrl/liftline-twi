import { redirect } from "next/navigation";
import ProfileForm, { type ProfileFormValues } from "@/components/ProfileForm";
import { createClient } from "@/lib/supabase/server";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, bio, onboarded")
    .eq("id", user.id)
    .maybeSingle();
  const { data: settings } = await supabase
    .from("profile_settings")
    .select("goal_type, goal_text, target_bodyweight_kg, target_date, default_visibility, hide_absolute_kg")
    .eq("user_id", user.id)
    .maybeSingle();

  const initialValues: ProfileFormValues = {
    username: profile?.username ?? "",
    display_name: profile?.display_name ?? user.user_metadata.display_name ?? "",
    bio: profile?.bio ?? "",
    goal_type: settings?.goal_type ?? "general",
    goal_text: settings?.goal_text ?? "",
    target_bodyweight_kg: settings?.target_bodyweight_kg ?? null,
    target_date: settings?.target_date ?? null,
    default_visibility: settings?.default_visibility === "followers" ? "followers" : "private",
    hide_absolute_kg: settings?.hide_absolute_kg ?? false,
  };

  return (
    <main className="min-h-screen bg-bg px-4 py-8">
      <div className="mx-auto w-full max-w-[480px]">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">LiftLine</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-primary">Build your training identity.</h1>
          <p className="mt-4 text-secondary">Three quick choices, then you can start logging.</p>
        </div>
        <ProfileForm initialValues={initialValues} mode="onboarding" />
      </div>
    </main>
  );
}
