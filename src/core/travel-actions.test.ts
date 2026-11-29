/** Tests for when a commute switch and the community-wide actions are offered. */
import { describe, expect, it } from "vitest";
import { contextOf } from "./plan-inputs";
import { sampleDay } from "./sample";
import { commuteAction, communityActions } from "./travel-actions";
import { DEFAULT_PROFILE, type Profile } from "./types";

const winter = sampleDay("2026-11-17", 180);
const society = (over: Partial<Profile> = {}): Profile => ({
  ...DEFAULT_PROFILE,
  audience: "community",
  households: 40,
  ...over,
});
const ids = (p: Profile) => communityActions(contextOf(p, winter)).map((a) => a.id);

describe("commuteAction", () => {
  it("offers nothing greener to someone who already walks to work", () => {
    const walker: Profile = {
      ...DEFAULT_PROFILE,
      commute: { mode: "walk", km: 2, daysPerWeek: 5 },
    };
    expect(commuteAction(contextOf(walker, winter))).toBeNull();
  });
});

describe("communityActions", () => {
  it("offers a clean-air room, a carpool roster and a no-burning pledge to a two-wheeler society", () => {
    expect(ids(society())).toEqual(["clean_air_room", "carpool", "no_burning"]);
    const carpool = communityActions(contextOf(society(), winter)).find((a) => a.id === "carpool");
    expect(carpool?.params).toEqual({ n: 40, joined: 12 });
  });

  it("skips the clean-air room when homes already run good purifiers", () => {
    const home = { ...DEFAULT_PROFILE.home, purifier: "good" as const };
    expect(ids(society({ home }))).not.toContain("clean_air_room");
  });

  it("skips the carpool when people already travel by bus", () => {
    expect(ids(society({ commute: { mode: "bus", km: 12, daysPerWeek: 5 } }))).not.toContain(
      "carpool",
    );
  });

  it("skips the carpool when the car trip saves no carbon because it has no length", () => {
    expect(ids(society({ commute: { mode: "car", km: 0, daysPerWeek: 5 } }))).toEqual([
      "clean_air_room",
      "no_burning",
    ]);
  });
});
