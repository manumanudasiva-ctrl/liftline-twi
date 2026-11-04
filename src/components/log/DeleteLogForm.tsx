"use client";

import { deleteLog } from "@/app/(app)/log/actions";
import Button from "@/components/ui/Button";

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
      <Button className="px-2 text-xs text-muted hover:text-[color:color-mix(in_srgb,var(--color-danger)_70%,var(--color-danger-foreground))] focus-visible:text-[color:color-mix(in_srgb,var(--color-danger)_70%,var(--color-danger-foreground))]" size="sm" variant="ghost" type="submit">
        Delete
      </Button>
    </form>
  );
}
