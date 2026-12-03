import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import { LOCAL_UPLOAD_PREFIX, MAX_COVER_BYTES, sniffImageType } from "@/lib/uploads/event-image";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * Event cover upload (Create / Edit event). Takes one image as multipart form data in
 * the field "file" and answers { url } for the form to save as the event's imageUrl.
 *
 * Storage: Vercel Blob when a store is connected (BLOB_READ_WRITE_TOKEN, which Vercel adds
 * when you connect a Blob store to the project). Without one, local development falls back
 * to public/uploads; production refuses, because Vercel's disk isn't kept between requests.
 */
export async function POST(request: Request) {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return fail("Only organizers can upload event images.", 403);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return fail("Couldn't read the upload. Please try again.", 400);
  }
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image to upload.", 400);
  if (file.size > MAX_COVER_BYTES) return fail("That image is too large. Pick one under 4 MB.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) return fail("Upload a JPG, PNG or WebP image.", 415);

  const name = `${randomUUID()}.${type.ext}`;
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`event-covers/${organizer.id}/${name}`, Buffer.from(bytes), {
        access: "public",
        contentType: type.mime,
        cacheControlMaxAge: 60 * 60 * 24 * 365, // names are unique, so the file never changes
      });
      return NextResponse.json({ url: blob.url });
    }

    if (process.env.NODE_ENV !== "production") {
      const dir = path.join(process.cwd(), "public", LOCAL_UPLOAD_PREFIX);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, name), bytes);
      return NextResponse.json({ url: `${LOCAL_UPLOAD_PREFIX}${name}` });
    }
  } catch (err) {
    console.error("event cover upload failed", err);
    return fail("Couldn't upload the image. Please try again.", 500);
  }

  console.error("event cover upload: no BLOB_READ_WRITE_TOKEN set in production");
  return fail("Image uploads aren't set up yet. Ask the site admin to connect a Vercel Blob store.", 503);
}
