/** Tests for when the mask and outdoor-exercise advice is, and is not, given to a household. */
import { describe, expect, it } from "vitest";
import { contextOf } from "./plan-inputs";
import { exerciseAction, maskAction } from "./routine-actions";
import { sampleDay } from "./sample";
import { DEFAULT_PROFILE, type Profile } from "./types";

const winter = sampleDay("2026-11-17", 180);
const noWorkout: Profile["lifestyle"] = { ...DEFAULT_PROFILE.lifestyle, outdoorExercise: false };

describe("maskAction", () => {
  it("asks a two-wheeler commuter to wear an N95 on a polluted day", () => {
    const action = maskAction(contextOf(DEFAULT_PROFILE, winter));
    expect(action).toMatchObject({ id: "mask", cost: "low", params: { open: 1 } });
  });

  it("skips the mask for a few minutes in a closed car with no outdoor workout", () => {
    const driver: Profile = {
      ...DEFAULT_PROFILE,
      commute: { mode: "car", km: 0.5, daysPerWeek: 5 },
      lifestyle: noWorkout,
    };
    const c = contextOf(driver, winter);
    expect(c.meanAqi).toBeGreaterThan(100);
    expect(maskAction(c)).toBeNull();
  });
});

describe("exerciseAction", () => {
  it("says nothing to someone who does not exercise outdoors", () => {
    const p: Profile = { ...DEFAULT_PROFILE, lifestyle: noWorkout };
    expect(exerciseAction(contextOf(p, winter))).toBeNull();
  });

  it("says nothing on a day with no outdoor smog to avoid", () => {
    expect(exerciseAction(contextOf(DEFAULT_PROFILE, sampleDay("2026-11-17", 0)))).toBeNull();
  });

  it("moves the workout indoors for someone at home all day in smog", () => {
    const wfh: Profile = {
      ...DEFAULT_PROFILE,
      commute: { mode: "wfh", km: 0, daysPerWeek: 0 },
    };
    expect(exerciseAction(contextOf(wfh, winter))?.params).toEqual({ when: "indoors" });
  });

  it("moves a commuter's workout to the cleanest daytime hour", () => {
    const action = exerciseAction(contextOf(DEFAULT_PROFILE, winter));
    expect(action?.params.when).toBe(14);
    expect(action?.impactPct).toBeGreaterThanOrEqual(3);
  });
});
