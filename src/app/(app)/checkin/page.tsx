import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import CheckinCapture from "@/components/checkin/CheckinCapture";
import { todayMadrid } from "@/lib/dates";
import { signCheckinUrls } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export default async function CheckinPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const today = todayMadrid();
  const [{ data: existing }, { data: settings }] = await Promise.all([
    supabase.from("checkins").select("photo_path, visibility").eq("user_id", user.id).eq("checkin_date", today).maybeSingle(),
    supabase.from("profile_settings").select("default_visibility").eq("user_id", user.id).maybeSingle(),
  ]);
  const signed = existing ? await signCheckinUrls([existing.photo_path]) : {};

  return (
    <section className="py-6">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Today · Madrid</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">One photo. That&apos;s the check-in.</h1>
        <p className="mt-3 max-w-sm text-sm leading-6 text-secondary">No lift or personal record attached. Just mark that you showed up today.</p>
      </div>

      {existing ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          {signed[existing.photo_path] && <img className="aspect-square w-full object-cover" src={signed[existing.photo_path]} alt="Your gym check-in today" />}
          <div className="p-4">
            <div className="flex items-center gap-2 text-accent"><CheckCircle2 size={18} aria-hidden="true" /><p className="font-semibold">Checked in today</p></div>
            <p className="mt-2 text-sm capitalize text-muted">{existing.visibility} visibility</p>
            <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:text-secondary" href="/feed">Back to today →</Link>
          </div>
        </div>
      ) : (
        <CheckinCapture defaultVisibility={settings?.default_visibility ?? "private"} today={today} />
      )}
    </section>
  );
}
