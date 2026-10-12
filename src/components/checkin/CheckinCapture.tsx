"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createCheckin, type CheckinActionState } from "@/app/(app)/checkin/actions";
import { createClient } from "@/lib/supabase/client";
import { todayMadrid } from "@/lib/dates";

const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30";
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
    <form ref={formRef} action={action} onSubmit={handleSubmit} className="mt-6 space-y-5">
      <div>
        <label className="block text-sm font-medium text-zinc-200" htmlFor="checkin-photo">Photo</label>
        <input
          className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-lime-400 file:px-3 file:py-2 file:font-semibold file:text-zinc-950`}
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
          {showFlash && <div className="checkin-flash-overlay pointer-events-none absolute inset-0 bg-white" data-testid="checkin-flash" aria-hidden="true" />}
        </div>
      )}

      <label className="block text-sm font-medium text-zinc-200" htmlFor="checkin-caption">
        Caption <span className="font-normal text-zinc-500">(optional)</span>
        <textarea
          className={`${inputClass} min-h-20 py-3`}
          id="checkin-caption"
          value={caption}
          maxLength={280}
          onChange={(event) => setCaption(event.target.value)}
          placeholder="What are you working on?"
          disabled={busy}
        />
      </label>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3">
        <input className="mt-1 h-4 w-4 accent-lime-400" type="checkbox" checked={sharing} onChange={(event) => setSharing(event.target.checked)} disabled={busy} />
        <span>
          <span className="block text-sm font-medium text-zinc-100">Share with followers</span>
          <span className="block text-xs text-zinc-500">Leave off to keep this check-in private.</span>
        </span>
      </label>

      <input ref={photoPathRef} type="hidden" name="photo_path" />
      <input ref={captionRef} type="hidden" name="caption" />
      <input ref={visibilityRef} type="hidden" name="visibility" />

      <p className="text-xs leading-5 text-zinc-500">Photo must be taken today in-app. One per day. This is what makes your log believable.</p>
      {error && <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">{error}</p>}
      <button className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={busy}>
        {uploading ? "Uploading…" : pending ? "Saving…" : "Post today’s check-in"}
      </button>
    </form>
  );
}
