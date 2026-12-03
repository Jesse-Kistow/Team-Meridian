// Rules for event cover uploads. Pure (no Node or Next imports) so the browser form,
// the upload route and the event validation all share them, and they can be unit tested.

/** The browser shrinks covers before uploading, so real uploads are far below this. */
export const MAX_COVER_BYTES = 4 * 1024 * 1024; // 4 MB, under Vercel's 4.5 MB request limit

/** What the file picker accepts. HEIC etc. can't be drawn by most browsers, so they're left out. */
export const COVER_INPUT_ACCEPT = "image/jpeg,image/png,image/webp";

/** Longest side of the resized cover, in pixels. */
export const COVER_MAX_DIMENSION = 1600;

/** Where uploads land when there's no Vercel Blob store (local development only). */
export const LOCAL_UPLOAD_PREFIX = "/uploads/event-covers/";

export type CoverImageType = { mime: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" };

/**
 * Reads the image type from the file's first bytes. The browser's own `type` is just a
 * label the client chose, so the server trusts the bytes instead.
 */
export function sniffImageType(bytes: Uint8Array): CoverImageType | null {
  const at = (i: number) => bytes[i];
  if (bytes.length >= 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => at(i) === b))
    return { mime: "image/png", ext: "png" };
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

/** A cover saved by the local-development fallback, e.g. "/uploads/event-covers/abc.jpg". */
export function isLocalUploadPath(v: string): boolean {
  return new RegExp(`^${LOCAL_UPLOAD_PREFIX.replace(/\//g, "\\/")}[A-Za-z0-9_-]+\\.(jpg|png|webp)$`).test(v);
}

/** Scales width × height down to fit within `max` on the longest side, keeping the ratio. */
export function fitWithin(width: number, height: number, max = COVER_MAX_DIMENSION): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
