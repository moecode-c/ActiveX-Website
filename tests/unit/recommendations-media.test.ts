import { describe, expect, it } from "vitest";
import { scoreRecommendations } from "@/lib/gamification";
import { ALLOWED_IMAGE_TYPES, isAllowedImageType, mediaUrl } from "@/lib/media";

describe("scoreRecommendations", () => {
  const events = [
    { title: "Chess Night", tags: ["chess"], type: "social" },
    { title: "Football Training", tags: ["football", "training"], type: "training" },
    { title: "Basketball 3v3", tags: ["basketball"], type: "match" },
  ];

  it("puts tag matches first", () => {
    const out = scoreRecommendations(events, ["Basketball"], []);
    expect(out[0].title).toBe("Basketball 3v3");
  });

  it("nudges types the member already attends", () => {
    const out = scoreRecommendations(events, [], ["training", "training"]);
    expect(out[0].title).toBe("Football Training");
  });

  it("does not mutate the input", () => {
    const copy = [...events];
    scoreRecommendations(events, ["chess"], []);
    expect(events).toEqual(copy);
  });
});

describe("media helpers", () => {
  it("allows the image types browsers render inline", () => {
    for (const t of ALLOWED_IMAGE_TYPES) expect(isAllowedImageType(t)).toBe(true);
  });
  it("refuses anything else", () => {
    for (const t of ["text/html", "application/pdf", "image/tiff", ""]) {
      expect(isAllowedImageType(t)).toBe(false);
    }
  });
  it("builds a stable public URL", () => {
    expect(mediaUrl("abc")).toBe("/api/media/abc");
  });
});
