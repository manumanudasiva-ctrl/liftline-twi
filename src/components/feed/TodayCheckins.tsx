import Link from "next/link";
import { Camera, Flame } from "lucide-react";
import Avatar from "@/components/Avatar";
import type { Database } from "@/lib/types/db";

type TodayCheckin = Database["public"]["Functions"]["get_today_checkins"]["Returns"][number];

export default function TodayCheckins({ checkins, urls, streak }: { checkins: TodayCheckin[]; urls: Record<string, string>; streak: number }) {
  const hasMine = checkins.some((checkin) => checkin.is_me);

  return (
    <section className="mb-6 border-y border-border py-4" aria-labelledby="today-checkins-heading">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Flame className="text-accent" size={18} aria-hidden="true" /><span>{streak} day streak</span></p>
          <h2 className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-muted" id="today-checkins-heading">Friends here today</h2>
        </div>
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-bg" href="/checkin"><Camera size={17} aria-hidden="true" />{hasMine ? "View mine" : "Check in"}</Link>
      </div>

      <div className="mt-4 flex gap-4 overflow-x-auto pb-1">
        {checkins.map((checkin) => (
          <Link className="w-16 shrink-0 text-center" href={checkin.is_me ? "/checkin" : `/u/${checkin.username}`} key={checkin.checkin_id}>
            <span className="mx-auto block h-14 w-14 rounded-full border-2 border-accent p-0.5">
              {urls[checkin.photo_path]
                ? <img className="h-full w-full rounded-full object-cover" src={urls[checkin.photo_path]} alt={`${checkin.display_name}'s check-in`} />
                : <Avatar className="h-full w-full" name={checkin.display_name} src={checkin.avatar_url} size={40} />}
            </span>
            <span className="mt-1 block truncate text-xs text-secondary">{checkin.is_me ? "You" : checkin.display_name}</span>
          </Link>
        ))}
        {checkins.length === 0 && <p className="py-3 text-sm text-muted">No friends have checked in yet. You can set the pace.</p>}
      </div>
    </section>
  );
}
