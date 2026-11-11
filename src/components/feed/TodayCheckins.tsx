import Link from "next/link";
import { Camera, Flame } from "lucide-react";
import Avatar from "@/components/Avatar";
import type { Database } from "@/lib/types/db";

type TodayCheckin = Database["public"]["Functions"]["get_today_checkins"]["Returns"][number];

export default function TodayCheckins({ checkins, urls, streak, todayState, frozenDays }: { checkins: TodayCheckin[]; urls: Record<string, string>; streak: number; todayState: string; frozenDays: number }) {
  const mine = checkins.find((checkin) => checkin.is_me);
  const friends = checkins.filter((checkin) => !checkin.is_me);

  return (
    <section className="mb-6" aria-labelledby="today-checkins-heading">
      <h2 className="sr-only" id="today-checkins-heading">Today&apos;s check-ins</h2>
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link className="w-16 shrink-0 text-center" href="/checkin">
          {mine ? (
            <span className="mx-auto block h-16 w-16 rounded-full border-2 border-accent p-0.5">
              {urls[mine.photo_path] ? <img className="h-full w-full rounded-full object-cover" src={urls[mine.photo_path]} alt="Your check-in today" /> : <Avatar className="h-full w-full" name={mine.display_name} src={mine.avatar_url} size={40} />}
            </span>
          ) : (
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-accent/70 bg-surface text-accent"><Camera size={24} aria-hidden="true" /></span>
          )}
          <span className="mt-2 block truncate text-xs font-semibold text-accent">{mine ? "You" : "Check in"}</span>
        </Link>
        {friends.map((checkin) => (
          <Link className="w-16 shrink-0 text-center" href={`/u/${checkin.username}`} key={checkin.checkin_id}>
            <span className="mx-auto block h-16 w-16 rounded-full border-2 border-accent p-0.5">
              {urls[checkin.photo_path] ? <img className="h-full w-full rounded-full object-cover" src={urls[checkin.photo_path]} alt={`${checkin.display_name}'s check-in`} /> : <Avatar className="h-full w-full" name={checkin.display_name} src={checkin.avatar_url} size={40} />}
            </span>
            <span className="mt-2 block truncate text-xs text-secondary">{checkin.display_name}</span>
          </Link>
        ))}
        {friends.length === 0 && <p className="self-center py-3 text-sm text-muted">No friends have checked in yet.</p>}
      </div>
      <div className="mt-3 flex min-h-12 items-center gap-3 rounded-2xl border border-border bg-surface px-4">
        <Flame className="shrink-0 text-warning" size={19} aria-hidden="true" />
        <p className="text-sm text-secondary"><strong className="text-primary">{streak} day streak</strong><span> · {todayState === "done" ? "checked in today" : "today is still open"}</span>{frozenDays > 0 && <span> · ❄ {frozenDays} rest {frozenDays === 1 ? "day" : "days"} frozen</span>}</p>
      </div>
    </section>
  );
}
