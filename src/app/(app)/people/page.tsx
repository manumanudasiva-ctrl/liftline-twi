import Link from "next/link";
import ProfileRow, { type Person } from "@/components/people/ProfileRow";
import { ApproveRequestForm, DeclineForm } from "@/components/people/PeopleActions";
import { createClient } from "@/lib/supabase/server";

type Relation = { follower_id: string; followee_id: string; status: "pending" | "accepted" };

function personMap(people: Person[]) {
  return new Map(people.map((person) => [person.id, person]));
}

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQuery } = await searchParams;
  const query = rawQuery?.trim().slice(0, 50) ?? "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: relations } = await supabase
    .from("follows")
    .select("follower_id, followee_id, status")
    .or(`follower_id.eq.${user.id},followee_id.eq.${user.id}`);
  const relationshipRows = (relations ?? []) as Relation[];
  const relationFor = (personId: string) => relationshipRows.find((relation) => relation.follower_id === user.id && relation.followee_id === personId);
  const incomingFor = (personId: string) => relationshipRows.some((relation) => relation.follower_id === personId && relation.followee_id === user.id && relation.status === "pending");

  const ids = new Set<string>();
  const requests = relationshipRows.filter((relation) => relation.followee_id === user.id && relation.status === "pending");
  const following = relationshipRows.filter((relation) => relation.follower_id === user.id && relation.status === "accepted");
  const followers = relationshipRows.filter((relation) => relation.followee_id === user.id && relation.status === "accepted");
  for (const relation of [...requests, ...following, ...followers]) ids.add(relation.follower_id === user.id ? relation.followee_id : relation.follower_id);

  let searchPeople: Person[] = [];
  if (query) {
    const [usernameResult, displayNameResult] = await Promise.all([
      supabase.from("profiles").select("id, username, display_name").neq("id", user.id).ilike("username", `%${query}%`).limit(20),
      supabase.from("profiles").select("id, username, display_name").neq("id", user.id).ilike("display_name", `%${query}%`).limit(20),
    ]);
    const combined = [...(usernameResult.data ?? []), ...(displayNameResult.data ?? [])] as Person[];
    searchPeople = Array.from(new Map(combined.map((person) => [person.id, person])).values()).slice(0, 20);
    for (const person of searchPeople) ids.add(person.id);
  }

  const { data: people } = ids.size
    ? await supabase.from("profiles").select("id, username, display_name").in("id", [...ids])
    : { data: [] };
  const peopleById = personMap((people ?? []) as Person[]);
  const profile = (id: string) => peopleById.get(id);

  return (
    <section className="py-5">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <Link className="text-sm text-zinc-500 hover:text-zinc-200" href="/feed">← Feed</Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">People</h1>
        </div>
      </div>

      <form className="flex gap-2" method="get">
        <label className="sr-only" htmlFor="people-search">Search people</label>
        <input className="min-h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30" id="people-search" name="q" defaultValue={query} placeholder="Search username or name" />
        <button className="min-h-11 rounded-xl bg-lime-400 px-4 text-sm font-semibold text-zinc-950 hover:bg-lime-300" type="submit">Search</button>
      </form>

      {query && (
        <PeopleSection title="Search results">
          {searchPeople.length === 0 ? <li className="px-1 py-4 text-sm text-zinc-500">No people found. Try another name.</li> : searchPeople.map((person) => {
            const relation = relationFor(person.id);
            return <ProfileRow key={person.id} person={person} status={relation?.status ?? null} incomingPending={incomingFor(person.id)} />;
          })}
        </PeopleSection>
      )}

      <PeopleSection title="Requests" count={requests.length}>
        {requests.length === 0 ? <p className="px-1 py-4 text-sm text-zinc-500">No pending requests. Search for a training partner to grow your circle.</p> : requests.map((relation) => {
          const person = profile(relation.follower_id);
          if (!person) return null;
          return (
            <li className="flex items-center gap-3 border-b border-zinc-800 py-3 last:border-b-0" key={person.id}>
              <div className="min-w-0 flex-1"><Link className="font-medium text-zinc-100 hover:text-lime-400" href={`/u/${person.username}`}>{person.display_name}</Link><p className="text-xs text-zinc-500">@{person.username}</p></div>
              <div className="flex gap-2"><ApproveRequestForm followerId={person.id} /><DeclineForm followerId={person.id} /></div>
            </li>
          );
        })}
      </PeopleSection>

      <PeopleSection title="Following" count={following.length}>
        {following.length === 0 ? <li className="px-1 py-4 text-sm text-zinc-500">Your circle is empty. Use the search above to find someone to follow.</li> : following.map((relation) => {
          const person = profile(relation.followee_id);
          if (!person) return null;
          return <ProfileRow key={person.id} person={person} status="accepted" />;
        })}
      </PeopleSection>

      <PeopleSection title="Followers" count={followers.length}>
        {followers.length === 0 ? <li className="px-1 py-4 text-sm text-zinc-500">No accepted followers yet. Keep showing up and share your progress when ready.</li> : followers.map((relation) => {
          const person = profile(relation.follower_id);
          if (!person) return null;
          return (
            <li className="flex items-center gap-3 border-b border-zinc-800 py-3 last:border-b-0" key={person.id}>
              <div className="min-w-0 flex-1"><Link className="font-medium text-zinc-100 hover:text-lime-400" href={`/u/${person.username}`}>{person.display_name}</Link><p className="text-xs text-zinc-500">@{person.username}</p></div>
              <DeclineForm followerId={person.id} label="Remove" />
            </li>
          );
        })}
      </PeopleSection>
    </section>
  );
}

function PeopleSection({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mt-8" aria-labelledby={`${title.toLowerCase().replaceAll(" ", "-")}-heading`}>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-lime-400" id={`${title.toLowerCase().replaceAll(" ", "-")}-heading`}>
        {title}{count !== undefined && <span className="text-zinc-600">{count}</span>}
      </h2>
      <ul className="rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4">{children}</ul>
    </section>
  );
}
