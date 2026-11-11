"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarCheck, Camera, ChevronLeft, ChevronRight, Dumbbell, Megaphone, Scale, X } from "lucide-react";
import ProgressPostComposer from "@/components/feed/ProgressPostComposer";
import type { ProofVisibility } from "@/lib/proof-visibility";

type CreateSheetProps = {
  defaultVisibility: ProofVisibility;
  onClose: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  streak: number;
};

const focusableSelector = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export default function CreateSheet({ defaultVisibility, onClose, returnFocusRef, streak }: CreateSheetProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<"menu" | "post">("menu");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnFocus = returnFocusRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...(dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      returnFocus?.focus();
    };
  }, [onClose, returnFocusRef]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <button className="absolute inset-0 bg-bg/80" type="button" aria-label="Close create sheet" onClick={onClose} />
      <div ref={dialogRef} className="relative max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] border border-border bg-surface px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="create-sheet-title">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {view === "post" && <button className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-secondary hover:bg-surface-2 hover:text-primary" type="button" onClick={() => setView("menu")} aria-label="Back to create options"><ChevronLeft size={20} aria-hidden="true" /></button>}
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-primary" id="create-sheet-title">Create</h2>
          </div>
          <button ref={closeRef} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-secondary hover:bg-surface-2 hover:text-primary" type="button" onClick={onClose} aria-label="Close create sheet"><X size={22} aria-hidden="true" /></button>
        </div>

        {view === "post" ? (
          <ProgressPostComposer defaultVisibility={defaultVisibility} initiallyOpen hideClose onClose={onClose} />
        ) : (
          <div className="space-y-3">
            <CreateLink className="border-accent/50 bg-accent/10" href="/checkin" icon={<Camera aria-hidden="true" />} title="Check in" description="Today’s gym photo · keeps your streak" onClick={onClose} aside={`${streak} day${streak === 1 ? "" : "s"}`} />
            <CreateLink href="/log" icon={<Dumbbell aria-hidden="true" />} title="Log workout" description="Lift, calisthenics, cardio, or mobility" onClick={onClose} />
            <CreateLink href="/log?tab=bodyweight" icon={<Scale aria-hidden="true" />} title="Log bodyweight" description="Private training record" onClick={onClose} />
            <button className="flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-border bg-surface-2 p-3 text-left transition-colors hover:border-secondary" type="button" onClick={() => setView("post")}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cardio/15 text-cardio"><Megaphone size={22} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold text-primary">Post progress</span><span className="mt-1 block text-sm text-muted">Share a PR, milestone, or goal</span></span>
              <ChevronRight className="shrink-0 text-muted" size={20} aria-hidden="true" />
            </button>
            <Link className="flex min-h-12 items-center gap-3 rounded-xl border border-dashed border-border px-4 text-sm text-secondary hover:border-secondary hover:text-primary" href="/plan" onClick={onClose}><CalendarCheck className="text-accent" size={18} aria-hidden="true" /><span className="flex-1">Open today&apos;s plan</span><ChevronRight size={18} aria-hidden="true" /></Link>
          </div>
        )}
      </div>
    </div>
  );
}

function CreateLink({ href, icon, title, description, aside, onClick, className = "" }: { href: string; icon: React.ReactNode; title: string; description: string; aside?: string; onClick: () => void; className?: string }) {
  return (
    <Link className={`flex min-h-[76px] items-center gap-4 rounded-2xl border border-border bg-surface-2 p-3 transition-colors hover:border-secondary ${className}`} href={href} onClick={onClick}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold text-primary">{title}</span><span className="mt-1 block text-sm text-muted">{description}</span></span>
      {aside ? <span className="shrink-0 rounded-full bg-bg px-3 py-1 text-xs font-bold text-accent">{aside}</span> : <ChevronRight className="shrink-0 text-muted" size={20} aria-hidden="true" />}
    </Link>
  );
}
