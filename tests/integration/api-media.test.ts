import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as upload } from "@/app/api/uploads/route";
import { GET as media } from "@/app/api/media/[id]/route";
import { MAX_UPLOAD_BYTES } from "@/lib/media";
import { makeUser, signInAs } from "./helpers";

// 1×1 transparent PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

function uploadRequest(file?: File) {
  const body = new FormData();
  if (file) body.set("file", file);
  return new NextRequest("http://localhost/api/uploads", { method: "POST", body });
}

function get(id: string) {
  return media(new NextRequest(`http://localhost/api/media/${id}`), {
    params: Promise.resolve({ id }),
  });
}

describe("POST /api/uploads", () => {
  it("is closed to signed-out visitors", async () => {
    const res = await upload(uploadRequest(new File([PNG], "a.png", { type: "image/png" })));
    expect(res.status).toBe(401);
  });

  it("is closed to suspended accounts", async () => {
    await signInAs(await makeUser({ status: "suspended" }));
    const res = await upload(uploadRequest(new File([PNG], "a.png", { type: "image/png" })));
    expect(res.status).toBe(401);
  });

  it("asks for a file", async () => {
    await signInAs(await makeUser());
    expect((await upload(uploadRequest())).status).toBe(400);
  });

  it("refuses non-images", async () => {
    await signInAs(await makeUser());
    const res = await upload(uploadRequest(new File(["<script>"], "x.html", { type: "text/html" })));
    expect(res.status).toBe(415);
  });

  it("refuses oversized images", async () => {
    await signInAs(await makeUser());
    const big = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], "big.png", { type: "image/png" });
    expect((await upload(uploadRequest(big))).status).toBe(413);
  });

  it("stores an image and serves it back with cache and safety headers", async () => {
    await signInAs(await makeUser());
    const res = await upload(uploadRequest(new File([PNG], "dot.png", { type: "image/png" })));
    expect(res.status).toBe(201);
    const stored = await res.json();
    expect(stored).toMatchObject({ name: "dot.png", size: PNG.length, contentType: "image/png" });
    expect(stored.url).toBe(`/api/media/${stored.id}`);

    const served = await get(stored.id);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("cache-control")).toContain("immutable");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(served.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG)).toBe(true);
  });
});

describe("GET /api/media/:id", () => {
  it("404s on a malformed id", async () => {
    expect((await get("not-an-object-id")).status).toBe(404);
  });

  it("404s on an id that holds nothing", async () => {
    expect((await get("0123456789abcdef01234567")).status).toBe(404);
  });
});
