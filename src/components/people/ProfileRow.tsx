import Link from "next/link";
import { ApproveRequestForm, FollowButton } from "@/components/people/PeopleActions";

export type Person = { id: string; username: string; display_name: string };

export default function ProfileRow({ person, status, incomingPending = false }: { person: Person; status: "pending" | "accepted" | null; incomingPending?: boolean }) {
  return (
    <li className="flex items-center gap-3 border-b border-zinc-800 py-3 last:border-b-0">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-lime-400">{person.display_name.slice(0, 1).toUpperCase() || "L"}</div>
      <div className="min-w-0 flex-1">
        <Link className="block truncate font-medium text-zinc-100 hover:text-lime-400" href={`/u/${person.username}`}>{person.display_name}</Link>
        <p className="truncate text-xs text-zinc-500">@{person.username}</p>
      </div>
      {incomingPending ? <ApproveRequestForm followerId={person.id} /> : <FollowButton targetId={person.id} status={status} />}
    </li>
  );
}
