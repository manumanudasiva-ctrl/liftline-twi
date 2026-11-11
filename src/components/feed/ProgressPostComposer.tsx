"use client";

import { Camera, ImagePlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { createProgressPost, type ProgressPostActionState } from "@/app/(app)/posts/actions";
import { resizeProofImage } from "@/components/checkin/CheckinCapture";
import Button from "@/components/ui/Button";
import { inputStyles } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import type { ProofVisibility } from "@/lib/proof-visibility";
import type { ProgressPostKind } from "@/lib/social-posts";

const initialState: ProgressPostActionState = { ok: false };
const kinds: Array<{ value: ProgressPostKind; label: string }> = [
  { value: "pr", label: "PR" },
  { value: "milestone", label: "Milestone" },
  { value: "goal", label: "Goal" },
];

type ProgressPostComposerProps = {
  defaultKind?: ProgressPostKind;
  defaultLiftLogId?: string;
  defaultText?: string;
  defaultVisibility: ProofVisibility;
  initiallyOpen?: boolean;
  hideClose?: boolean;
  prSummary?: string;
  onClose?: () => void;
};

export default function ProgressPostComposer({
  defaultKind = "milestone",
  defaultLiftLogId,
  defaultText = "",
  defaultVisibility,
  initiallyOpen = false,
  hideClose = false,
  prSummary,
  onClose,
}: ProgressPostComposerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(initiallyOpen);
  const [state, action, pending] = useActionState(createProgressPost, initialState);
  const [kind, setKind] = useState<ProgressPostKind>(defaultKind);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const photoPathRef = useRef<HTMLInputElement>(null);
  const allowNativeSubmit = useRef(false);
  const handledSubmitId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!state.ok || !state.submitId || handledSubmitId.current === state.submitId) return;
    handledSubmitId.current = state.submitId;
    formRef.current?.reset();
    setFile(null);
    setUploadError(null);
    setOpen(false);
    router.refresh();
    onClose?.();
  }, [onClose, router, state]);

  const close = () => {
    setOpen(false);
    setFile(null);
    setUploadError(null);
    onClose?.();
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (allowNativeSubmit.current) {
      allowNativeSubmit.current = false;
      return;
    }
    if (!file) return;

    event.preventDefault();
    setUploading(true);
    setUploadError(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Your session has expired. Sign in again.");
      const image = await resizeProofImage(file);
      const path = `${user.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("post-photos").upload(path, image, {
        contentType: "image/jpeg",
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw new Error("Could not upload that photo. Try again.");
      if (photoPathRef.current) photoPathRef.current.value = path;
      allowNativeSubmit.current = true;
      form.requestSubmit();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Could not prepare that photo.");
    } finally {
      setUploading(false);
    }
  };

  if (!open) {
    return <Button className="w-full" variant="secondary" onClick={() => setOpen(true)}>Share progress</Button>;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4" aria-labelledby="progress-composer-heading">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Progress post</p>
          <h2 className="mt-2 text-xl font-semibold text-primary" id="progress-composer-heading">What moved forward?</h2>
        </div>
        {!hideClose && <Button aria-label="Close composer" size="sm" variant="ghost" onClick={close}><X size={18} aria-hidden="true" /></Button>}
      </div>

      <form ref={formRef} action={action} onSubmit={submit} className="mt-4 space-y-4">
        <input type="hidden" name="lift_log_id" value={defaultLiftLogId ?? ""} />
        <input ref={photoPathRef} type="hidden" name="photo_path" />
        <fieldset>
          <legend className="sr-only">Post type</legend>
          <div className="grid grid-cols-3 gap-2">
            {kinds.map((option) => (
              <label className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-xs font-semibold ${kind === option.value ? "border-accent bg-surface-2 text-primary" : "border-border text-muted"}`} key={option.value}>
                <input className="sr-only" type="radio" name="kind" value={option.value} checked={kind === option.value} onChange={() => setKind(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        {prSummary && <div className="rounded-xl border border-accent bg-surface-2 px-4 py-3"><p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">PR card</p><p className="mt-1 text-sm font-semibold text-primary">{prSummary}</p></div>}

        <label className="block text-sm font-medium text-primary">
          Post
          <textarea className={`${inputStyles} min-h-28 py-3`} defaultValue={defaultText} maxLength={500} name="text" placeholder="Add context, a lesson, or what comes next…" />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-primary">
            <Camera size={17} aria-hidden="true" /> Camera
            <input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-primary">
            <ImagePlus size={17} aria-hidden="true" /> Library
            <input className="sr-only" type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
        </div>
        {previewUrl && <img className="aspect-[4/3] w-full rounded-xl object-cover" src={previewUrl} alt="Selected post photo preview" />}

        <fieldset>
          <legend className="text-sm font-medium text-primary">Visibility</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(["private", "followers", "public"] as const).map((visibility) => (
              <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border px-2 text-xs capitalize text-secondary has-[:checked]:border-accent has-[:checked]:bg-surface-2 has-[:checked]:text-primary" key={visibility}>
                <input className="sr-only" type="radio" name="visibility" value={visibility} defaultChecked={visibility === defaultVisibility} />
                {visibility}
              </label>
            ))}
          </div>
        </fieldset>

        {(uploadError || state.error) && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-3 text-sm text-warning" role="alert">{uploadError ?? state.error}</p>}
        <Button className="w-full" size="lg" type="submit" disabled={pending || uploading}>{uploading ? "Uploading…" : pending ? "Posting…" : "Post update"}</Button>
      </form>
    </section>
  );
}
