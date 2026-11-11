"use client";

import Link from "next/link";
import { Camera, CheckCircle2, Globe2, ImagePlus, Lock, Users } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { createCheckin, type CheckinActionState } from "@/app/(app)/checkin/actions";
import Button from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import type { ProofVisibility } from "@/lib/proof-visibility";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const initialState: CheckinActionState = { ok: false };

export function resizeProofImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Choose an image from your camera or photo library."));
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      reject(new Error("That photo is larger than 20 MB. Choose a smaller photo."));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Your browser could not prepare that photo."));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(objectUrl);
        if (!blob) reject(new Error("Your browser could not prepare that photo."));
        else if (blob.size > MAX_UPLOAD_BYTES) reject(new Error("That photo is still too large after resizing. Choose a smaller photo."));
        else resolve(blob);
      }, "image/jpeg", 0.8);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That photo format could not be opened. Try a JPEG, PNG, or WebP image."));
    };
    image.src = objectUrl;
  });
}

export default function CheckinCapture({ defaultVisibility, today }: { defaultVisibility: ProofVisibility; today: string }) {
  const [state, action, pending] = useActionState(createCheckin, initialState);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const photoPathRef = useRef<HTMLInputElement>(null);
  const allowNativeSubmit = useRef(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseFile = (nextFile?: File) => {
    setError(null);
    if (!nextFile) return;
    if (!nextFile.type.startsWith("image/")) {
      setError("Choose an image from your camera or photo library.");
      return;
    }
    if (nextFile.size > MAX_SOURCE_BYTES) {
      setError("That photo is larger than 20 MB. Choose a smaller photo.");
      return;
    }
    setFile(nextFile);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (allowNativeSubmit.current) {
      allowNativeSubmit.current = false;
      return;
    }
    if (!file) {
      event.preventDefault();
      setError("Take today’s photo first.");
      return;
    }

    event.preventDefault();
    setUploading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Your session has expired. Sign in again.");
      const image = await resizeProofImage(file);
      const path = `${user.id}/${today}-${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await supabase.storage.from("checkins").upload(path, image, {
        contentType: "image/jpeg",
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) throw new Error("Could not upload that photo. Try again.");
      if (photoPathRef.current) photoPathRef.current.value = path;
      allowNativeSubmit.current = true;
      form.requestSubmit();
    } catch (uploadFailure) {
      setError(uploadFailure instanceof Error ? uploadFailure.message : "Could not prepare that photo.");
    } finally {
      setUploading(false);
    }
  };

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-accent bg-surface p-6" role="status">
        <div className="flex items-center gap-2 text-accent"><CheckCircle2 size={20} aria-hidden="true" /><p className="font-semibold">Checked in for today</p></div>
        <p className="mt-3 text-sm text-secondary">Your photo is separate from your training log and progress posts.</p>
        <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:text-secondary" href="/feed">See today&apos;s feed →</Link>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} onSubmit={submit} className="space-y-6">
      <input ref={photoPathRef} type="hidden" name="photo_path" />

      <div className="grid grid-cols-2 gap-2">
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-bg">
          <Camera size={18} aria-hidden="true" /> Open camera
          <input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(event) => chooseFile(event.target.files?.[0])} />
        </label>
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-primary">
          <ImagePlus size={18} aria-hidden="true" /> Photo library
          <input className="sr-only" type="file" accept="image/*" onChange={(event) => chooseFile(event.target.files?.[0])} />
        </label>
      </div>
      <p className="text-xs leading-5 text-muted">Camera blocked? Choose a photo taken today from your library. Images are resized before upload.</p>

      {previewUrl ? <img className="aspect-square w-full rounded-2xl object-cover" src={previewUrl} alt="Today’s check-in preview" /> : <div className="flex aspect-square items-center justify-center rounded-2xl border border-dashed border-border bg-surface text-sm text-muted">Today&apos;s photo will appear here</div>}

      <fieldset>
        <legend className="text-sm font-semibold text-primary">Who can see this check-in?</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <VisibilityOption icon={Lock} label="Private" value="private" defaultVisibility={defaultVisibility} />
          <VisibilityOption icon={Users} label="Followers" value="followers" defaultVisibility={defaultVisibility} />
          <VisibilityOption icon={Globe2} label="Public" value="public" defaultVisibility={defaultVisibility} />
        </div>
      </fieldset>

      {(error || state.error) && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{error ?? state.error}</p>}
      <Button className="w-full" size="lg" type="submit" disabled={!file || pending || uploading}>{uploading ? "Uploading…" : pending ? "Checking in…" : "Check in"}</Button>
    </form>
  );
}

function VisibilityOption({ icon: Icon, label, value, defaultVisibility }: { icon: typeof Lock; label: string; value: ProofVisibility; defaultVisibility: ProofVisibility }) {
  return (
    <label className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface px-2 text-xs font-semibold text-muted has-[:checked]:border-accent has-[:checked]:bg-surface-2 has-[:checked]:text-primary">
      <Icon size={17} aria-hidden="true" /> {label}
      <input className="sr-only" type="radio" name="visibility" value={value} defaultChecked={value === defaultVisibility} />
    </label>
  );
}
