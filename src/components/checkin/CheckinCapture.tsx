"use client";

import { Camera, Globe2, ImagePlus, Lock, Users } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import type { ProofVisibility } from "@/lib/proof-visibility";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type ExistingProof = {
  id: string;
  imageUrl: string;
  visibility: ProofVisibility;
};

export type ProofSelection = {
  checkinId: string | null;
  file: File | null;
  previewUrl: string;
  visibility: ProofVisibility;
};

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
        if (!blob) {
          reject(new Error("Your browser could not prepare that photo."));
        } else if (blob.size > MAX_UPLOAD_BYTES) {
          reject(new Error("That photo is still too large after resizing. Choose a smaller photo."));
        } else {
          resolve(blob);
        }
      }, "image/jpeg", 0.8);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That photo format could not be opened. Try a JPEG, PNG, or WebP image."));
    };
    image.src = objectUrl;
  });
}

export default function CheckinCapture({
  existingProof,
  onContinue,
  onSkip,
}: {
  existingProof?: ExistingProof | null;
  onContinue: (selection: ProofSelection) => void;
  onSkip: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<ProofVisibility>("private");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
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

  if (existingProof) {
    return (
      <section aria-labelledby="proof-heading" className="space-y-4">
        <ProofHeading />
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <img className="aspect-square w-full object-cover" src={existingProof.imageUrl} alt="Today’s workout proof" />
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <span className="text-sm font-semibold text-primary">Today’s proof</span>
            <VisibilityLabel visibility={existingProof.visibility} />
          </div>
        </div>
        <Button className="w-full" size="lg" type="button" onClick={() => onContinue({ checkinId: existingProof.id, file: null, previewUrl: existingProof.imageUrl, visibility: existingProof.visibility })}>
          Use today’s proof
        </Button>
        <Button className="w-full" variant="secondary" type="button" onClick={onSkip}>Continue without proof</Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="proof-heading" className="space-y-6">
      <ProofHeading />

      <div className="grid grid-cols-2 gap-4">
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-4 text-sm font-semibold text-primary hover:border-secondary">
          <Camera size={18} aria-hidden="true" />
          Camera
          <input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(event) => chooseFile(event.target.files?.[0])} />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-4 text-sm font-semibold text-primary hover:border-secondary">
          <ImagePlus size={18} aria-hidden="true" />
          Photo library
          <input className="sr-only" type="file" accept="image/*" onChange={(event) => chooseFile(event.target.files?.[0])} />
        </label>
      </div>
      <p className="text-xs leading-5 text-muted">Camera unavailable or permission denied? Use Photo library instead. Photos up to 20 MB are resized before upload.</p>

      {previewUrl && (
        <div className="overflow-hidden rounded-2xl border border-border">
          <img className="aspect-square w-full object-cover" src={previewUrl} alt="Selected workout proof preview" />
        </div>
      )}

      <fieldset>
        <legend className="text-sm font-semibold text-primary">Who can see this proof?</legend>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <VisibilityOption icon={Globe2} label="Public" value="public" selected={visibility === "public"} onSelect={setVisibility} />
          <VisibilityOption icon={Users} label="Followers" value="followers" selected={visibility === "followers"} onSelect={setVisibility} />
          <VisibilityOption icon={Lock} label="Private" value="private" selected={visibility === "private"} onSelect={setVisibility} />
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">Public is visible to any signed-in LiftLine member. Private is visible only to you.</p>
      </fieldset>

      {error && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{error}</p>}

      <Button
        className="w-full"
        size="lg"
        type="button"
        disabled={!file || !previewUrl}
        onClick={() => {
          if (!file || !previewUrl) {
            setError("Take a photo or choose one from your library first.");
            return;
          }
          onContinue({ checkinId: null, file, previewUrl, visibility });
        }}
      >
        Continue to workout log
      </Button>
      <Button className="w-full" variant="secondary" type="button" onClick={onSkip}>Skip proof</Button>
    </section>
  );
}

function ProofHeading() {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Step 1 of 2 · Optional</p>
      <h2 id="proof-heading" className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-primary">Add workout proof</h2>
      <p className="mt-4 text-sm leading-6 text-secondary">Take a photo now or choose one from your library. You decide who can see it.</p>
    </div>
  );
}

function VisibilityOption({
  icon: Icon,
  label,
  value,
  selected,
  onSelect,
}: {
  icon: typeof Lock;
  label: string;
  value: ProofVisibility;
  selected: boolean;
  onSelect: (value: ProofVisibility) => void;
}) {
  return (
    <label className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-2 py-4 text-xs font-semibold ${selected ? "border-accent bg-surface-2 text-primary" : "border-border bg-surface text-muted"}`}>
      <Icon size={18} aria-hidden="true" />
      {label}
      <input className="sr-only" type="radio" name="proof-visibility" value={value} checked={selected} onChange={() => onSelect(value)} />
    </label>
  );
}

function VisibilityLabel({ visibility }: { visibility: ProofVisibility }) {
  const label = visibility === "public" ? "Public" : visibility === "followers" ? "Followers" : "Private";
  return <span className="rounded-full border border-border bg-surface-2 px-2 py-1 text-xs font-semibold text-secondary">{label}</span>;
}
