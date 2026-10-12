import { redirect } from "next/navigation";
import ProfileForm, { type ProfileFormValues } from "@/components/ProfileForm";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("username, display_name, bio, onboarded").eq("id", user.id).maybeSingle(),
    supabase
      .from("profile_settings")
      .select("goal_type, goal_text, target_bodyweight_kg, target_date, default_visibility, hide_absolute_kg")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!profile?.onboarded || !settings) {
    redirect("/onboarding");
  }

  const initialValues: ProfileFormValues = {
    username: profile.username,
    display_name: profile.display_name,
    bio: profile.bio,
    goal_type: settings.goal_type,
    goal_text: settings.goal_text,
    target_bodyweight_kg: settings.target_bodyweight_kg,
    target_date: settings.target_date,
    default_visibility: settings.default_visibility,
    hide_absolute_kg: settings.hide_absolute_kg,
  };

  return (
    <section className="py-5">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">Profile settings</p>
        <h1 className="mt-2 text-3xl font-black tracking-[-0.04em] text-zinc-100">Control your profile.</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Your privacy choices are yours to change.</p>
      </div>
      <ProfileForm initialValues={initialValues} mode="settings" />
      <form action="/auth/signout" method="post" className="mt-4">
        <button className="min-h-11 w-full rounded-xl border border-zinc-700 px-4 font-semibold text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100" type="submit">
          Sign out
        </button>
      </form>
    </section>
  );
}
