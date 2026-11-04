"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createCheckin, type CheckinActionState } from "@/app/(app)/checkin/actions";
import { createClient } from "@/lib/supabase/client";
import { todayMadrid } from "@/lib/dates";
import Button from "@/components/ui/Button";
import Input, { inputStyles } from "@/components/ui/Input";

const inputClass = inputStyles.replace("bg-bg", "bg-surface");
const initialState: CheckinActionState = { ok: false };

function resizeImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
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
        if (blob) resolve(blob);
        else reject(new Error("Your browser could not prepare that photo."));
      }, "image/jpeg", 0.8);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That photo could not be opened."));
    };
    image.src = objectUrl;
  });
}

export default function CheckinCapture({ userId, defaultVisibility }: { userId: string; defaultVisibility: "private" | "followers" }) {
  const [state, action, pending] = useActionState(createCheckin, initialState);
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [sharing, setSharing] = useState(defaultVisibility === "followers");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const photoPathRef = useRef<HTMLInputElement>(null);
  const captionRef = useRef<HTMLInputElement>(null);
  const visibilityRef = useRef<HTMLInputElement>(null);
  const allowNativeSubmit = useRef(false);
  const handledSubmitId = useRef<string | undefined>(undefined);
  const flashTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  useEffect(() => {
    if (!state.submitId || handledSubmitId.current === state.submitId) return;
    handledSubmitId.current = state.submitId;
    if (state.ok) {
      router.refresh();
    } else {
      if (photoPathRef.current) photoPathRef.current.value = "";
      setUploadError(null);
    }
  }, [router, state]);

  const uploadAndSubmit = async () => {
    if (!file || pending || uploading) {
      if (!file) setUploadError("Choose a photo first.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const image = await resizeImage(file);
      const path = `${userId}/${todayMadrid()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("checkins").upload(path, image, {
        contentType: "image/jpeg",
        cacheControl: "3600",
        upsert: false,
      });

      if (error) {
        await supabase.storage.from("checkins").remove([path]);
        setUploadError("Could not upload that photo. Try again.");
        return;
      }

      if (photoPathRef.current) photoPathRef.current.value = path;
      if (captionRef.current) captionRef.current.value = caption;
      if (visibilityRef.current) visibilityRef.current.value = sharing ? "followers" : "private";
      allowNativeSubmit.current = true;
      formRef.current?.requestSubmit();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Could not prepare that photo. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const triggerCaptureFeedback = () => {
    setShowFlash(true);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigator.vibrate?.(30);
    }
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setShowFlash(false), 180);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (allowNativeSubmit.current) {
      allowNativeSubmit.current = false;
      return;
    }
    event.preventDefault();
    void uploadAndSubmit();
  };

  const error = uploadError ?? state.error;
  const busy = uploading || pending;

  return (
    <form ref={formRef} action={action} onSubmit={handleSubmit} className="mt-6 space-y-6">
      <div>
        <label className="block text-sm font-medium text-primary" htmlFor="checkin-photo">Photo</label>
        <Input
          className={`${inputClass} file:mr-4 file:rounded-lg file:border file:border-border file:bg-surface-2 file:px-4 file:py-2 file:font-semibold file:text-primary`}
          id="checkin-photo"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setUploadError(null);
            if (event.target.files?.[0]) triggerCaptureFeedback();
          }}
          disabled={busy}
        />
      </div>

      {previewUrl && (
        <div className="relative overflow-hidden rounded-2xl">
          <img key={previewUrl} className="checkin-thumbnail-in aspect-square w-full rounded-2xl object-cover" src={previewUrl} alt="Selected check-in preview" />
          {showFlash && <div className="checkin-flash-overlay pointer-events-none absolute inset-0 bg-primary" data-testid="checkin-flash" aria-hidden="true" />}
        </div>
      )}

      <label className="block text-sm font-medium text-primary" htmlFor="checkin-caption">
        Caption <span className="font-normal text-muted">(optional)</span>
        <textarea
          className={`${inputClass} min-h-20 py-4`}
          id="checkin-caption"
          value={caption}
          maxLength={280}
          onChange={(event) => setCaption(event.target.value)}
          placeholder="What are you working on?"
          disabled={busy}
        />
      </label>

      <label className="flex min-h-11 cursor-pointer items-start gap-4 rounded-xl border border-border bg-surface px-4 py-4">
        <input className="mt-1 h-4 w-4 accent-accent" type="checkbox" checked={sharing} onChange={(event) => setSharing(event.target.checked)} disabled={busy} />
        <span>
          <span className="block text-sm font-medium text-primary">Share with followers</span>
          <span className="block text-xs text-muted">Leave off to keep this check-in private.</span>
        </span>
      </label>

      <input ref={photoPathRef} type="hidden" name="photo_path" />
      <input ref={captionRef} type="hidden" name="caption" />
      <input ref={visibilityRef} type="hidden" name="visibility" />

      <p className="text-xs leading-5 text-muted">Photo must be taken today in-app. One per day. This is what makes your log believable.</p>
      {error && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{error}</p>}
      <Button className="w-full" size="lg" type="submit" disabled={busy}>
        {uploading ? "Uploading…" : pending ? "Saving…" : "Post today’s check-in"}
      </Button>
    </form>
  );
}
