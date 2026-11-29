/** Tests for the plan inputs: averaging, and how recommended actions combine into one day's behaviour. */
import { describe, expect, it } from "vitest";
import type { Action } from "./action-model";
import { mean, recommended } from "./plan-inputs";
import { DEFAULT_PROFILE } from "./types";

const action = (id: Action["id"], params: Action["params"]): Action => ({
  id,
  group: "indoor",
  cost: "free",
  impactPct: 10,
  co2Kg: null,
  params,
});

describe("mean", () => {
  it("averages readings and gives zero, not NaN, for no readings", () => {
    expect(mean([100, 200, 300])).toBe(200);
    expect(mean([])).toBe(0);
  });
});

describe("recommended", () => {
  it("keeps windows shut all day when that is the advice", () => {
    expect(recommended(DEFAULT_PROFILE, [action("windows", { when: "closed" })]).windows).toBe(
      "closed",
    );
  });

  it("opens windows for the one advised hour", () => {
    expect(recommended(DEFAULT_PROFILE, [action("windows", { when: 14 })]).windows).toEqual({
      openHour: 14,
    });
  });

  it("switches to the advised fuel, and ignores a fuel the model does not know", () => {
    const toInduction = action("cooking_fuel", { to: "induction" });
    expect(recommended(DEFAULT_PROFILE, [toInduction]).cooking).toBe("induction");
    const unknown = action("cooking_fuel", { to: "coal" });
    expect(recommended(DEFAULT_PROFILE, [unknown]).cooking).toBe("lpg");
  });

  it("leaves habits alone for advice the model cannot measure", () => {
    const care = { ...action("protect_sensitive", { peak: "7, 8, 21" }), impactPct: null };
    expect(recommended(DEFAULT_PROFILE, [care])).toEqual(recommended(DEFAULT_PROFILE, []));
  });
});
