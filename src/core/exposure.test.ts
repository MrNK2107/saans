/** Tests for the exposure model's baseline habits and its handling of days with missing readings. */
import { describe, expect, it } from "vitest";
import { baselineBehaviour, exposure, indoorSeries } from "./exposure";
import { sampleDay } from "./sample";
import { DEFAULT_PROFILE, type Day, type Profile } from "./types";

const clean = sampleDay("2026-11-17", 0);
/** The same date with no PM2.5 readings at all, as a broken feed might deliver. */
const blank: Day = { ...clean, pm25: [] };

describe("baselineBehaviour", () => {
  it("starts from the household's own habits: the 06:00 workout, usual airing, no mask", () => {
    expect(baselineBehaviour(DEFAULT_PROFILE)).toEqual({
      mode: "two_wheeler",
      mask: "none",
      windows: "habit",
      purifier: "none",
      purifierWhenHome: true,
      cooking: "lpg",
      rangeHood: false,
      exerciseHour: 6,
    });
  });

  it("has no workout hour for someone who does not exercise outdoors", () => {
    const p: Profile = {
      ...DEFAULT_PROFILE,
      lifestyle: { ...DEFAULT_PROFILE.lifestyle, outdoorExercise: false },
    };
    expect(baselineBehaviour(p).exerciseHour).toBeNull();
  });
});

describe("missing readings", () => {
  const b = baselineBehaviour(DEFAULT_PROFILE);

  it("treats hours without a PM2.5 reading as clean outdoor air", () => {
    for (const persona of ["commuter", "homebody"] as const) {
      expect(exposure(blank, DEFAULT_PROFILE, b, persona)).toEqual(
        exposure(clean, DEFAULT_PROFILE, b, persona),
      );
    }
  });

  it("still counts the smoke from cooking indoors on such a day", () => {
    const indoor = indoorSeries(blank, DEFAULT_PROFILE, b, Array<boolean>(24).fill(true));
    expect(indoor).toHaveLength(24);
    // Breakfast is cooked at 07:00 and 08:00, so the kitchen air is dirtier then than before dawn.
    expect(indoor[8]).toBeGreaterThan(indoor[5] ?? Infinity);
  });
});
