"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addComment, type CommentActionState } from "@/app/(app)/p/[id]/actions";
import type { CommentTag } from "@/components/feed/TagChip";

const tags: Array<{ value: CommentTag; label: string; hint: string }> = [
  { value: "form_tip", label: "🛠 Form tip", hint: "Cue to try next session…" },
  { value: "encouragement", label: "💪 Encouragement", hint: "What did they do well…" },
  { value: "nutrition_idea", label: "🥗 Nutrition idea", hint: "One food/habit idea…" },
];

const initialState: CommentActionState = { ok: false };

export default function CommentComposer({ postId }: { postId: string }) {
  const [state, action, pending] = useActionState(addComment, initialState);
  const [tag, setTag] = useState<CommentTag | "">("");
  const [body, setBody] = useState("");
  const handledId = useRef<string | undefined>(undefined);
  const selectedTag = tags.find((item) => item.value === tag);

  useEffect(() => {
    if (!state.ok || !state.submitId || handledId.current === state.submitId) return;
    handledId.current = state.submitId;
    setTag("");
    setBody("");
  }, [state]);

  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <h2 className="text-lg font-semibold text-zinc-100">Give feedback</h2>
      <input type="hidden" name="post_id" value={postId} />
      <fieldset>
        <legend className="text-sm font-medium text-zinc-200">Choose one tag</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {tags.map((item) => (
            <label className={`flex min-h-16 cursor-pointer items-center justify-center rounded-xl border px-2 py-2 text-center text-xs font-medium transition ${tag === item.value ? "border-lime-400 bg-lime-400/10 text-lime-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`} key={item.value}>
              <input className="sr-only" type="radio" name="tag" value={item.value} checked={tag === item.value} onChange={() => setTag(item.value)} required />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium text-zinc-200">
        Comment
        <textarea className="mt-2 min-h-24 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30" name="body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={500} placeholder={selectedTag?.hint ?? "Select a tag first…"} required />
        <span className="mt-1 block text-right text-xs text-zinc-500">{body.length}/500</span>
      </label>
      {state.error && <p className="text-sm text-red-300" role="alert">{state.error}</p>}
      {state.ok && <p className="text-sm text-lime-300" role="status">Comment added.</p>}
      <button className="min-h-11 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={pending || !tag || body.trim().length === 0}>
        {pending ? "Sending…" : "Send feedback"}
      </button>
    </form>
  );
}
