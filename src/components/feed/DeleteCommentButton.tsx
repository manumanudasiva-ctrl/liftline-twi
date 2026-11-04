"use client";

import { useActionState, useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { deleteComment, type CommentActionState } from "@/app/(app)/p/[id]/actions";
import Button from "@/components/ui/Button";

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
        <Button className="gap-2 text-xs" variant="danger" type="submit" disabled={pending}>
          <Trash2 size={14} aria-hidden="true" />
          {pending ? "Deleting…" : "Delete"}
        </Button>
      </form>
      {state.error && <span className="text-xs text-warning" role="alert">{state.error}</span>}
    </div>
  );
}
