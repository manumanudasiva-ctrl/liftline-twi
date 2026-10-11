"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { approveFollow, declineOrRemove, requestFollow, unfollow, type FollowActionState } from "@/app/(app)/people/actions";

const initialState: FollowActionState = { ok: false };

function ActionMessage({ state }: { state: FollowActionState }) {
  if (state.error) return <span className="text-xs text-red-300" role="alert">{state.error}</span>;
  if (state.ok && state.message) return <span className="text-xs text-lime-300" role="status">{state.message}</span>;
  return null;
}

export function FollowButton({ targetId, status }: { targetId: string; status: "pending" | "accepted" | null }) {
  const [state, action, pending] = useActionState(requestFollow, initialState);
  const [unfollowState, unfollowAction, unfollowPending] = useActionState(unfollow, initialState);
  const handledId = useRef<string | undefined>(undefined);
  const handledUnfollowId = useRef<string | undefined>(undefined);
  const [acknowledgedMessage, setAcknowledgedMessage] = useState<string | undefined>(undefined);
  const [acknowledgedUnfollowMessage, setAcknowledgedUnfollowMessage] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!state.submitId || handledId.current === state.submitId) return;
    handledId.current = state.submitId;
    setAcknowledgedMessage(state.message);
  }, [state]);

  useEffect(() => {
    if (!unfollowState.submitId || handledUnfollowId.current === unfollowState.submitId) return;
    handledUnfollowId.current = unfollowState.submitId;
    setAcknowledgedUnfollowMessage(unfollowState.message);
  }, [unfollowState]);

  if (status === "accepted") {
    return (
      <div className="flex flex-col items-end gap-1">
        <form action={unfollowAction}>
          <input type="hidden" name="target_id" value={targetId} />
          <button className="min-h-11 rounded-xl border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-300 hover:border-red-400 hover:text-red-300 disabled:opacity-60" type="submit" disabled={unfollowPending}>
            {unfollowPending ? "Removing…" : "Following"}
          </button>
        </form>
        <ActionMessage state={{ ...unfollowState, message: acknowledgedUnfollowMessage }} />
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="flex flex-col items-end gap-1">
        <span className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-500">Requested</span>
        <ActionMessage state={{ ...state, message: acknowledgedMessage }} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={action}>
        <input type="hidden" name="target_id" value={targetId} />
        <button className="min-h-11 rounded-xl bg-lime-400 px-3 py-2 text-sm font-semibold text-zinc-950 hover:bg-lime-300 disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Follow"}
        </button>
      </form>
      <ActionMessage state={{ ...state, message: acknowledgedMessage }} />
    </div>
  );
}

export function ApproveRequestForm({ followerId }: { followerId: string }) {
  const [state, action, pending] = useActionState(approveFollow, initialState);
  const handledId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.submitId && handledId.current !== state.submitId) handledId.current = state.submitId;
  }, [state.submitId]);

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={action}>
        <input type="hidden" name="follower_id" value={followerId} />
        <button className="min-h-11 rounded-xl bg-lime-400 px-3 py-2 text-sm font-semibold text-zinc-950 hover:bg-lime-300 disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Approving…" : "Approve"}
        </button>
      </form>
      <ActionMessage state={state} />
    </div>
  );
}

export function DeclineForm({ followerId, label = "Decline" }: { followerId: string; label?: string }) {
  const [state, action, pending] = useActionState(declineOrRemove, initialState);
  const handledId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.submitId && handledId.current !== state.submitId) handledId.current = state.submitId;
  }, [state.submitId]);

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={action}>
        <input type="hidden" name="follower_id" value={followerId} />
        <button className="min-h-11 rounded-xl border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-300 hover:border-red-400 hover:text-red-300 disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Removing…" : label}
        </button>
      </form>
      <ActionMessage state={state} />
    </div>
  );
}
