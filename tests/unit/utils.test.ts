import { describe, expect, it } from "vitest";
import {
  ageTurningToday,
  birthdayParts,
  cn,
  compactNumber,
  formatDate,
  formatTime,
  initials,
  isBirthdayToday,
  pct,
  plural,
  randomCode,
  relativeTime,
  shuffle,
  slugify,
  weekKey,
  weekStart,
} from "@/lib/utils";

describe("slugify", () => {
  it("lowercases, strips punctuation and joins words with dashes", () => {
    expect(slugify("  Football Training — Week 7! ")).toBe("football-training-week-7");
  });
  it("collapses repeated dashes", () => {
    expect(slugify("a -- b")).toBe("a-b");
  });
  it("caps the length at 80", () => {
    expect(slugify("x".repeat(200))).toHaveLength(80);
  });
});

describe("initials", () => {
  it("takes the first letter of the first two words", () => {
    expect(initials("youssef hassan el-sayed")).toBe("YH");
  });
  it("copes with a single name and extra whitespace", () => {
    expect(initials("  Nour  ")).toBe("N");
  });
});

describe("cn", () => {
  it("merges conflicting tailwind classes, last one wins", () => {
    expect(cn("p-2", false && "hidden", "p-4")).toBe("p-4");
  });
});

describe("formatDate / formatTime", () => {
  it("returns a dash for an invalid date instead of 'Invalid Date'", () => {
    expect(formatDate("not a date")).toBe("—");
    expect(formatTime("not a date")).toBe("—");
  });
  it("formats in en-GB order", () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe("5 Jan 2026");
  });
});

describe("relativeTime", () => {
  it("says 'just now' for under a minute", () => {
    expect(relativeTime(new Date())).toBe("just now");
  });
  it("picks the largest whole unit", () => {
    expect(relativeTime(new Date(Date.now() - 3 * 86400000))).toBe("3 days ago");
    expect(relativeTime(new Date(Date.now() + 2 * 3600000))).toBe("in 2 hours");
  });
});

describe("weekStart / weekKey (Egypt week starts Saturday)", () => {
  it("maps every day of a week to the same Saturday", () => {
    // Saturday 14 Nov 2026 … Friday 20 Nov 2026
    const keys = new Set<string>();
    for (let d = 14; d <= 20; d++) keys.add(weekKey(new Date(2026, 10, d, 15)));
    expect([...keys]).toEqual(["2026-11-14"]);
  });
  it("rolls over on the next Saturday", () => {
    expect(weekKey(new Date(2026, 10, 21))).toBe("2026-11-21");
  });
  it("returns midnight on a Saturday", () => {
    const s = weekStart(new Date(2026, 10, 18, 22, 30));
    expect(s.getDay()).toBe(6);
    expect([s.getHours(), s.getMinutes()]).toEqual([0, 0]);
  });
});

describe("pct", () => {
  it("guards against divide-by-zero", () => {
    expect(pct(5, 0)).toBe(0);
  });
  it("rounds", () => {
    expect(pct(1, 3)).toBe(33);
  });
});

describe("compactNumber / plural", () => {
  it("compacts", () => {
    expect(compactNumber(12_500)).toBe("12.5K");
  });
  it("pluralises", () => {
    expect(plural(1, "member")).toBe("1 member");
    expect(plural(2, "member")).toBe("2 members");
    expect(plural(0, "person", "people")).toBe("0 people");
  });
});

describe("randomCode", () => {
  it("uses only unambiguous characters", () => {
    for (let i = 0; i < 50; i++) expect(randomCode(12)).toMatch(/^[A-HJ-NP-Z2-9]{12}$/);
  });
});

describe("shuffle", () => {
  it("is deterministic with a seed and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = shuffle(input, 42);
    const b = shuffle(input, 42);
    expect(a).toEqual(b);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...a].sort()).toEqual(input);
  });
});

describe("birthdays", () => {
  it("reads the calendar date from the UTC parts", () => {
    expect(birthdayParts("2004-03-09")).toEqual({ month: 2, day: 9, year: 2004 });
    expect(birthdayParts(null)).toBeNull();
    expect(birthdayParts("garbage")).toBeNull();
  });
  it("matches on the right day", () => {
    expect(isBirthdayToday("2004-03-09", new Date(2026, 2, 9))).toBe(true);
    expect(isBirthdayToday("2004-03-09", new Date(2026, 2, 10))).toBe(false);
  });
  it("celebrates leap-day birthdays on 28 Feb in a common year", () => {
    expect(isBirthdayToday("2004-02-29", new Date(2027, 1, 28))).toBe(true);
    expect(isBirthdayToday("2004-02-29", new Date(2028, 1, 28))).toBe(false);
    expect(isBirthdayToday("2004-02-29", new Date(2028, 1, 29))).toBe(true);
  });
  it("computes the age they turn, rejecting nonsense", () => {
    expect(ageTurningToday("2004-03-09", new Date(2026, 2, 9))).toBe(22);
    expect(ageTurningToday("1800-01-01", new Date(2026, 0, 1))).toBeNull();
  });
});
