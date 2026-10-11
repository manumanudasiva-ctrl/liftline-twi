"use client";

import { useActionState, useEffect, useRef } from "react";
import { deleteComment, type CommentActionState } from "@/app/(app)/p/[id]/actions";

const initialState: CommentActionState = { ok: false };

export default function DeleteCommentButton({ commentId, postId }: { commentId: string; postId: string }) {
  const [state, action, pending] = useActionState(deleteComment, initialState);
  const handledId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.submitId && handledId.current !== state.submitId) handledId.current = state.submitId;
  }, [state.submitId]);

  return (
    <div className="flex items-center gap-2">
      <form action={action}>
        <input type="hidden" name="comment_id" value={commentId} />
        <input type="hidden" name="post_id" value={postId} />
        <button className="text-xs text-zinc-600 hover:text-red-300 disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>
      </form>
      {state.error && <span className="text-xs text-red-300" role="alert">{state.error}</span>}
    </div>
  );
}
