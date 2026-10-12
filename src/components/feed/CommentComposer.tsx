"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Apple, Heart, Wrench, type LucideIcon } from "lucide-react";
import { addComment, type CommentActionState } from "@/app/(app)/p/[id]/actions";
import type { CommentTag } from "@/components/feed/TagChip";

const tags: Array<{ value: CommentTag; label: string; hint: string; icon: LucideIcon }> = [
  { value: "form_tip", label: "Form tip", hint: "Cue to try next session…", icon: Wrench },
  { value: "encouragement", label: "Encouragement", hint: "What did they do well…", icon: Heart },
  { value: "nutrition_idea", label: "Nutrition idea", hint: "One food/habit idea…", icon: Apple },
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
    <form action={action} className="mt-6 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-xl shadow-black/10">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">Your turn</p>
        <h2 className="mt-2 text-xl font-black tracking-[-0.03em] text-zinc-100">Give feedback</h2>
      </div>
      <input type="hidden" name="post_id" value={postId} />
      <fieldset>
        <legend className="text-sm font-medium text-zinc-200">Choose one tag</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {tags.map((item) => (
            <label className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 py-2 text-center text-xs font-bold transition ${tag === item.value ? "border-lime-400 bg-lime-400/10 text-lime-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`} key={item.value}>
              <input className="sr-only" type="radio" name="tag" value={item.value} checked={tag === item.value} onChange={() => setTag(item.value)} required />
              <item.icon size={15} aria-hidden="true" />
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
