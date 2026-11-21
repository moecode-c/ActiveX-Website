import { NextResponse, type NextRequest } from "next/server";
import { Readable } from "node:stream";
import { readMedia } from "@/lib/media";

export const runtime = "nodejs";

/**
 * Serves an uploaded image. The id is the file's own, so the bytes behind a URL
 * never change — which is what lets this cache forever.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let file;
  try {
    file = await readMedia(id);
  } catch {
    return new NextResponse("Storage unavailable", { status: 503 });
  }

  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(Readable.toWeb(file.stream as Readable) as ReadableStream, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.filename)}"`,
      /* An SVG is a document; stop it running scripts against our origin. */
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
