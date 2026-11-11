import Link from "next/link";
import { Bell, MessageCircle, UserPlus } from "lucide-react";
import Avatar from "@/components/Avatar";
import { formatMadridDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export default async function ActivityPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: requestRows }, { data: ownPosts }] = await Promise.all([
    supabase.from("follows").select("follower_id, created_at").eq("followee_id", user.id).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("posts").select("id").eq("user_id", user.id),
  ]);
  const postIds = (ownPosts ?? []).map((post) => post.id);
  const { data: replyRows } = postIds.length ? await supabase.from("comments").select("id, post_id, author_id, body, created_at").in("post_id", postIds).neq("author_id", user.id).order("created_at", { ascending: false }).limit(30) : { data: [] };
  const profileIds = [...new Set([...(requestRows ?? []).map((row) => row.follower_id), ...(replyRows ?? []).map((row) => row.author_id)])];
  const { data: profiles } = profileIds.length ? await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", profileIds) : { data: [] };
  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const activity = [
    ...(requestRows ?? []).map((row) => ({ type: "request" as const, id: `request-${row.follower_id}`, actorId: row.follower_id, createdAt: row.created_at, postId: null, body: null })),
    ...(replyRows ?? []).map((row) => ({ type: "reply" as const, id: row.id, actorId: row.author_id, createdAt: row.created_at, postId: row.post_id, body: row.body })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return <section className="py-6"><div className="flex items-center gap-3"><Bell className="text-accent" size={22} aria-hidden="true" /><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Activity</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-primary">What needs you</h1></div></div>{activity.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-border px-4 py-10 text-center"><p className="font-semibold text-primary">You&apos;re caught up.</p><p className="mt-2 text-sm text-muted">Follow requests and replies to your posts appear here.</p></div> : <ol className="mt-8 divide-y divide-border rounded-2xl border border-border bg-surface">{activity.map((item) => { const actor = profilesById.get(item.actorId); const href = item.type === "request" ? "/people" : `/p/${item.postId}`; return <li key={item.id}><Link className="flex min-h-20 items-start gap-3 px-4 py-4 hover:bg-surface-2" href={href}><Avatar name={actor?.display_name ?? "LiftLine member"} src={actor?.avatar_url} /><span className="min-w-0 flex-1"><span className="block text-sm text-primary"><strong>{actor?.display_name ?? "Someone"}</strong> {item.type === "request" ? "sent you a follow request." : "replied to your post."}</span>{item.body && <span className="mt-1 block truncate text-xs text-muted">{item.body}</span>}<time className="mt-1 block text-xs text-muted" dateTime={item.createdAt}>{formatMadridDateTime(item.createdAt)}</time></span>{item.type === "request" ? <UserPlus className="mt-1 shrink-0 text-secondary" size={18} aria-hidden="true" /> : <MessageCircle className="mt-1 shrink-0 text-secondary" size={18} aria-hidden="true" />}</Link></li>; })}</ol>}</section>;
}
