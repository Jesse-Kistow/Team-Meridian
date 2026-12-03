"use client";

import { useId, useRef, useState } from "react";
import { ImageIcon, PencilIcon, XIcon } from "./OrganizerIcons";
import { COVER_INPUT_ACCEPT, MAX_COVER_BYTES, fitWithin } from "@/lib/uploads/event-image";

type Props = {
  /** The current cover: a Blob URL, a local /uploads path, or "" for none. */
  value: string;
  onChange: (url: string) => void;
  /** Lets the form hold its Save / Publish buttons while a file is on its way up. */
  onUploadingChange?: (uploading: boolean) => void;
};

/**
 * Shrinks a photo to at most 1600px on its longest side and re-encodes it as JPEG, so a
 * 10 MB phone photo goes up as a few hundred KB. Transparent PNGs get a white background.
 */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

export default function CoverImageUpload({ value, onChange, onUploadingChange }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange?.(busy);
  };

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!COVER_INPUT_ACCEPT.split(",").includes(file.type)) {
      setError("Pick a JPG, PNG or WebP image.");
      return;
    }
    setBusy(true);
    try {
      let body: Blob;
      try {
        body = await shrinkImage(file);
      } catch {
        // Couldn't draw it in the browser: send the original and let the server check it
        body = file;
      }
      if (body.size > MAX_COVER_BYTES) {
        setError("That image is too large. Pick one under 4 MB.");
        return;
      }
      const form = new FormData();
      form.append("file", body, file.name);
      const res = await fetch("/api/uploads/event-cover", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Couldn't upload the image. Please try again.");
        return;
      }
      onChange(data.url);
    } catch {
      setError("Couldn't upload the image. Check your connection and try again.");
    } finally {
      setBusy(false);
      // Picking the same file again should still trigger a change
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const buttonCls =
    "flex h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EEE7FF] text-sm font-bold text-[#713EFF] hover:bg-[#E2D6FF]";

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) void upload(e.dataTransfer.files[0]);
        }}
        className={`relative flex h-[250px] items-center justify-center overflow-hidden rounded-[20px] bg-[#EEE7FF] text-[#713EFF] ${dragging ? "ring-2 ring-[#713EFF]" : ""}`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Event cover preview" className="h-full w-full object-cover" />
        ) : (
          <label htmlFor={inputId} className="flex cursor-pointer flex-col items-center gap-2 px-6 text-center">
            <ImageIcon width={40} height={40} />
            <span className="text-sm font-bold">Upload a cover image</span>
            <span className="text-xs text-[#79747F]">Drag a photo here or browse. JPG, PNG or WebP.</span>
          </label>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold text-[#211E29]" aria-live="polite">
            Uploading…
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={COVER_INPUT_ACCEPT}
        className="sr-only"
        disabled={uploading}
        onChange={(e) => void upload(e.target.files?.[0])}
      />

      <div className="flex gap-3">
        <label htmlFor={inputId} className={`${buttonCls} ${uploading ? "pointer-events-none opacity-60" : ""}`}>
          <PencilIcon width={16} height={16} /> {value ? "Change image" : "Upload image"}
        </label>
        {value && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              setError("");
              onChange("");
            }}
            className="flex h-[50px] items-center justify-center gap-2 rounded-xl border border-[#E5E1E8] px-4 text-sm font-bold text-[#211E29] hover:border-[#713EFF] disabled:opacity-60"
          >
            <XIcon width={14} height={14} /> Remove
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-[#8C1D18]">
          {error}
        </p>
      )}
    </div>
  );
}
