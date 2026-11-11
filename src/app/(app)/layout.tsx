import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: settings }, { data: streak }] = await Promise.all([
    supabase.from("profiles").select("username, display_name, avatar_url, onboarded").eq("id", user.id).maybeSingle(),
    supabase.from("profile_settings").select("default_visibility").eq("user_id", user.id).maybeSingle(),
    supabase.rpc("get_checkin_streak"),
  ]);

  if (!profile?.onboarded) {
    redirect("/onboarding");
  }

  return <AppShell username={profile.username} displayName={profile.display_name} avatarUrl={profile.avatar_url} defaultVisibility={settings?.default_visibility ?? "private"} streak={streak?.[0]?.streak ?? 0}>{children}</AppShell>;
}
