import { describe, expect, it } from "vitest";
import {
  DEFAULT_LEVELS,
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  assignPermissionFor,
  canActOnRole,
  canAssignRole,
  isBoard,
  isClubWide,
  isLeadership,
  levelFor,
  requiresDepartment,
  roleHas,
  trackAllowsRole,
} from "@/lib/constants";

describe("role permissions", () => {
  it("gives plain members nothing", () => {
    for (const p of PERMISSIONS) expect(roleHas("member", p)).toBe(false);
  });

  it("gives the dev every permission, including ones not in its table", () => {
    for (const p of PERMISSIONS) expect(roleHas("dev", p)).toBe(true);
  });

  it("is monotonic: a higher seat holds everything a lower one does", () => {
    const ladder = ["co_head", "head", "vice_president", "president", "dev"] as const;
    for (let i = 1; i < ladder.length; i++) {
      for (const p of ROLE_PERMISSIONS[ladder[i - 1]]) {
        expect(roleHas(ladder[i], p), `${ladder[i]} should have ${p}`).toBe(true);
      }
    }
  });

  it("keeps dev-only permissions away from the President", () => {
    expect(roleHas("president", "accounts.edit_any")).toBe(false);
    expect(roleHas("president", "roles.assign_dev")).toBe(false);
  });

  it("keeps settings and seasons with the President", () => {
    expect(roleHas("vice_president", "settings.manage")).toBe(false);
    expect(roleHas("president", "settings.manage")).toBe(true);
  });
});

describe("role helpers", () => {
  it("isBoard starts at co_head", () => {
    expect(isBoard("member")).toBe(false);
    expect(isBoard("co_head")).toBe(true);
  });
  it("isLeadership starts at vice_president", () => {
    expect(isLeadership("head")).toBe(false);
    expect(isLeadership("vice_president")).toBe(true);
  });
  it("only another dev can act on a dev account", () => {
    expect(canActOnRole("president", "dev")).toBe(false);
    expect(canActOnRole("dev", "dev")).toBe(true);
    expect(canActOnRole("head", "member")).toBe(true);
  });
  it("a VP cannot name a President, but can name a Head", () => {
    expect(canAssignRole("vice_president", "president")).toBe(false);
    expect(canAssignRole("vice_president", "head")).toBe(true);
    expect(canAssignRole("president", "dev")).toBe(false);
  });
  it("maps each role to the permission it takes to assign it", () => {
    expect(assignPermissionFor("dev")).toBe("roles.assign_dev");
    expect(assignPermissionFor("vice_president")).toBe("roles.assign_vp");
    expect(assignPermissionFor("member")).toBe("roles.assign_head");
  });
  it("club-wide roles and delegates hold no department", () => {
    for (const r of ROLES) {
      if (isClubWide(r)) expect(requiresDepartment(r)).toBe(false);
    }
    expect(requiresDepartment("member", "department")).toBe(true);
    expect(requiresDepartment("member", "delegate")).toBe(false);
  });
  it("delegates can only be plain members", () => {
    expect(trackAllowsRole("delegate", "member")).toBe(true);
    expect(trackAllowsRole("delegate", "head")).toBe(false);
    expect(trackAllowsRole("department", "head")).toBe(true);
  });
});

describe("levelFor", () => {
  it("starts everyone at the first level", () => {
    const r = levelFor(0);
    expect(r.level.key).toBe("rookie");
    expect(r.next?.key).toBe("starter");
    expect(r.progress).toBe(0);
    expect(r.xpToNext).toBe(500);
  });

  it("crosses into a level exactly at its threshold", () => {
    expect(levelFor(499).level.key).toBe("rookie");
    expect(levelFor(500).level.key).toBe("starter");
  });

  it("reports progress through the current level", () => {
    // starter 500 → regular 1500, so 1000 is halfway
    const r = levelFor(1000);
    expect(r.progress).toBe(50);
    expect(r.xpIntoLevel).toBe(500);
  });

  it("caps at the top level", () => {
    const r = levelFor(1_000_000);
    expect(r.level.key).toBe("legend");
    expect(r.next).toBeNull();
    expect(r.progress).toBe(100);
    expect(r.xpToNext).toBe(0);
  });

  it("does not depend on the order levels are stored in", () => {
    const shuffled = [...DEFAULT_LEVELS].reverse();
    expect(levelFor(3600, shuffled).level.key).toBe("veteran");
  });
});
