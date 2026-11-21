import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { hasDB } from "@/lib/db";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  isAllowedImageType,
  storeMedia,
} from "@/lib/media";

export const runtime = "nodejs";

/**
 * Takes one image from a form and hands back the URL to save on whatever is
 * being edited. Any signed-in member can upload — the board posts covers and
 * galleries, everyone else their own avatar — but nobody logged out can.
 */
export async function POST(req: NextRequest) {
  if (!hasDB()) {
    return NextResponse.json({ error: "No database configured." }, { status: 503 });
  }

  const session = await getSession();
  if (!session || session.status !== "active") {
    return NextResponse.json({ error: "Log in to upload." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "That upload didn't arrive in one piece." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Pick a file first." }, { status: 400 });
  }

  if (!isAllowedImageType(file.type)) {
    const names = ALLOWED_IMAGE_TYPES.map((t) =>
      t.replace("image/", "").replace("+xml", "").toUpperCase(),
    ).join(", ");
    return NextResponse.json({ error: `Images only — ${names}.` }, { status: 415 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `That image is over ${MAX_UPLOAD_LABEL}. Try a smaller one.` },
      { status: 413 },
    );
  }

  try {
    const stored = await storeMedia(file, { uploadedBy: session.sub });
    return NextResponse.json(stored, { status: 201 });
  } catch {
    return NextResponse.json({ error: "The upload failed. Try again." }, { status: 500 });
  }
}
