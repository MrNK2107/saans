/** Tests for which indoor actions (purifier, hood, cooking fuel) a household is offered on a given day. */
import { describe, expect, it } from "vitest";
import { fuelAction, hoodAction, purifierAction } from "./home-actions";
import { contextOf } from "./plan-inputs";
import { sampleDay } from "./sample";
import { DEFAULT_PROFILE, type Profile } from "./types";

const winter = sampleDay("2026-11-17", 180);
const withHome = (home: Partial<Profile["home"]>, base: Profile = DEFAULT_PROFILE): Profile => ({
  ...base,
  home: { ...base.home, ...home },
});

/** A commuting couple with no one vulnerable at home, so the home persona is the commuter. */
const couple: Profile = {
  ...DEFAULT_PROFILE,
  members: { infants: 0, children: 0, adults: 2, seniors: 0 },
  lifestyle: { ...DEFAULT_PROFILE.lifestyle, outdoorExercise: false },
};
/** Smog only during office hours (09:00 to 15:00); the air is clean whenever the couple is home. */
const officeHoursSmog = {
  ...winter,
  pm25: winter.pm25.map((_, h) => (h >= 9 && h <= 15 ? 1500 : 0)),
};

describe("purifierAction", () => {
  it("recommends a good HEPA purifier to a household without one on a smoggy day", () => {
    const action = purifierAction(contextOf(DEFAULT_PROFILE, winter));
    expect(action).toMatchObject({ id: "purifier", cost: "medium", params: { owned: "none" } });
    expect(action?.impactPct).toBeGreaterThanOrEqual(3);
  });

  it("is not offered to a home that already runs a good purifier", () => {
    expect(purifierAction(contextOf(withHome({ purifier: "good" }), winter))).toBeNull();
  });

  it("is not offered when the smog only comes while everyone is out", () => {
    for (const purifier of ["none", "budget"] as const) {
      const c = contextOf(withHome({ purifier }, couple), officeHoursSmog);
      expect(c.home).toBe("commuter");
      expect(purifierAction(c)).toBeNull();
    }
  });
});

describe("hoodAction", () => {
  it("recommends a hood to someone cooking on an LPG flame without one", () => {
    const action = hoodAction(contextOf(DEFAULT_PROFILE, winter));
    expect(action).toMatchObject({ id: "hood", group: "indoor", cost: "low" });
  });

  it("is not offered to a kitchen that already has a hood", () => {
    expect(hoodAction(contextOf(withHome({ rangeHood: true }), winter))).toBeNull();
  });

  it("is not offered to someone cooking on induction, which has no flame", () => {
    expect(hoodAction(contextOf(withHome({ cooking: "induction" }), winter))).toBeNull();
  });
});

describe("fuelAction", () => {
  it("moves a wood or dung stove to LPG, not straight to induction", () => {
    const action = fuelAction(contextOf(withHome({ cooking: "biomass" }), winter));
    expect(action).toMatchObject({ id: "cooking_fuel", params: { to: "lpg" } });
  });

  it("moves an LPG flame to induction", () => {
    const action = fuelAction(contextOf(DEFAULT_PROFILE, winter));
    expect(action?.params).toEqual({ to: "induction" });
  });

  it("leaves induction and piped gas kitchens alone", () => {
    expect(fuelAction(contextOf(withHome({ cooking: "induction" }), winter))).toBeNull();
    expect(fuelAction(contextOf(withHome({ cooking: "png" }), winter))).toBeNull();
  });

  it("is not offered when a purifier and hood already make cooking smoke a minor share", () => {
    const equipped = withHome({ purifier: "good", rangeHood: true });
    expect(fuelAction(contextOf(equipped, winter))).toBeNull();
    // On a clean day the same kitchen's smoke matters, so the switch is worth it again.
    expect(fuelAction(contextOf(equipped, sampleDay("2026-11-17", 20)))).not.toBeNull();
  });
});
