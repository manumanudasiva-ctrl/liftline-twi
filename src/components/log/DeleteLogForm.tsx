"use client";

import { deleteLog } from "@/app/(app)/log/actions";

export default function DeleteLogForm({ id, logType }: { id: string; logType: "lift" | "bodyweight" }) {
  return (
    <form
      action={deleteLog}
      onSubmit={(event) => {
        if (!window.confirm("Delete this log?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="log_type" value={logType} />
      <button className="min-h-10 rounded-lg px-2 text-xs font-medium text-zinc-500 hover:text-red-300" type="submit">
        Delete
      </button>
    </form>
  );
}
