import { redirect } from "next/navigation";
import CheckinCapture from "@/components/checkin/CheckinCapture";
import { createClient } from "@/lib/supabase/server";
import { formatMadridDate, todayMadrid } from "@/lib/dates";
import { signCheckinUrls } from "@/lib/storage";

export default async function CheckinPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const today = todayMadrid();
  const [{ data: checkin }, { data: settings }] = await Promise.all([
    supabase.from("checkins").select("id, photo_path, checkin_date").eq("user_id", user.id).eq("checkin_date", today).maybeSingle(),
    supabase.from("profile_settings").select("default_visibility").eq("user_id", user.id).maybeSingle(),
  ]);

  const signedUrls = checkin ? await signCheckinUrls([checkin.photo_path]) : {};
  const imageUrl = checkin ? signedUrls[checkin.photo_path] : undefined;
  const { data: post } = checkin
    ? await supabase.from("posts").select("caption").eq("checkin_id", checkin.id).maybeSingle()
    : { data: null };

  return (
    <section className="py-5">
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime-400">Daily check-in</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-100">Show up today.</h1>
        <p className="mt-3 text-zinc-400">One in-app gym photo keeps your training log honest.</p>
      </div>

      {checkin ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          {imageUrl && <img className="aspect-square w-full rounded-2xl object-cover" src={imageUrl} alt="Today’s gym check-in" />}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-lime-400 px-3 py-1 text-xs font-bold text-zinc-950" title="Captured in-app on this date, one per day">
              ✓ Same-day check-in · {formatMadridDate(checkin.checkin_date)}
            </span>
            <span className="text-xs text-zinc-500">Captured in-app on this date, one per day</span>
          </div>
          {post?.caption && <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-300">{post.caption}</p>}
          <p className="mt-5 text-sm font-medium text-zinc-400">See you tomorrow.</p>
        </div>
      ) : (
        <CheckinCapture userId={user.id} defaultVisibility={settings?.default_visibility ?? "private"} />
      )}
    </section>
  );
}
