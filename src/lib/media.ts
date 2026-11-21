import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

/*
 * Uploaded images live in GridFS, in the same database as everything else.
 *
 * The alternative was a folder under public/, which breaks the moment the app
 * runs anywhere with a read-only filesystem, and object storage, which needs an
 * account and keys before the first photo can go up. The database is already
 * configured, so this works in development and in production without anyone
 * wiring anything. Swapping in R2 later means changing `store` and the URL this
 * returns; nothing else knows where the bytes are.
 */

const BUCKET = "media";

/** Everything a browser will render inline without a plugin. */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
] as const;

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const MAX_UPLOAD_LABEL = "8 MB";

export function isAllowedImageType(type: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(type);
}

async function bucket() {
  await connectDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("No database connection.");
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET });
}

export interface StoredMedia {
  id: string;
  url: string;
  name: string;
  size: number;
  contentType: string;
}

/** The public path for a stored file. Stable, and safe to save in a document. */
export function mediaUrl(id: string) {
  return `/api/media/${id}`;
}

export async function storeMedia(
  file: File,
  meta: { uploadedBy?: string | null } = {},
): Promise<StoredMedia> {
  const gfs = await bucket();
  const bytes = Buffer.from(await file.arrayBuffer());

  const upload = gfs.openUploadStream(file.name || "upload", {
    contentType: file.type,
    metadata: { uploadedBy: meta.uploadedBy ?? null, uploadedAt: new Date() },
  });

  await new Promise<void>((resolve, reject) => {
    upload.on("error", reject);
    upload.on("finish", () => resolve());
    upload.end(bytes);
  });

  const id = String(upload.id);
  return { id, url: mediaUrl(id), name: file.name, size: bytes.length, contentType: file.type };
}

export interface MediaFile {
  stream: NodeJS.ReadableStream;
  contentType: string;
  length: number;
  filename: string;
}

export async function readMedia(id: string): Promise<MediaFile | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const gfs = await bucket();
  const objectId = new mongoose.Types.ObjectId(id);
  const [doc] = await gfs.find({ _id: objectId }).limit(1).toArray();
  if (!doc) return null;

  return {
    stream: gfs.openDownloadStream(objectId),
    contentType: doc.contentType ?? "application/octet-stream",
    length: doc.length,
    filename: doc.filename,
  };
}

export async function deleteMedia(id: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(id)) return;
  const gfs = await bucket();
  try {
    await gfs.delete(new mongoose.Types.ObjectId(id));
  } catch {
    /* Already gone is the outcome we wanted. */
  }
}
