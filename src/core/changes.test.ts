/** Tests for applying assistant-proposed household changes and the exact sentences that describe them. */
import { describe, expect, it } from "vitest";
import { applyChange, describeChange, word } from "./changes";
import { DEFAULT_PROFILE, type Profile } from "./types";

const withCommute = (commute: Profile["commute"]): Profile => ({ ...DEFAULT_PROFILE, commute });

describe("applyChange", () => {
  it("keeps the commuting days someone already has when they only change vehicle", () => {
    const parttime = withCommute({ mode: "car", km: 12, daysPerWeek: 3 });
    const next = applyChange(parttime, { op: "set_commute_mode", mode: "bus" });
    expect(next?.commute).toEqual({ mode: "bus", km: 12, daysPerWeek: 3 });
  });

  it("assumes a five-day week when someone with no commuting days starts commuting", () => {
    const idle = withCommute({ mode: "car", km: 12, daysPerWeek: 0 });
    const next = applyChange(idle, { op: "set_commute_mode", mode: "metro" });
    expect(next?.commute.daysPerWeek).toBe(5);
  });

  it("refuses to return a profile that fails validation, even for an allowed change", () => {
    const broken: Profile = { ...DEFAULT_PROFILE, households: 0 };
    expect(applyChange(broken, { op: "set_purifier", level: "good" })).toBeNull();
  });
});

describe("word", () => {
  it("names modes, purifiers and fuels in everyday words", () => {
    expect(word("two_wheeler", "en")).toBe("two-wheeler");
    expect(word("png", "hi")).toBe("पाइप गैस");
  });

  it("falls back to the key itself for anything it has no word for", () => {
    expect(word("hovercraft", "en")).toBe("hovercraft");
    expect(word("hovercraft", "hi")).toBe("hovercraft");
  });
});

describe("describeChange", () => {
  it("says each change in plain English", () => {
    expect(describeChange({ op: "set_commute_mode", mode: "metro" }, "en")).toBe(
      "Commute by metro",
    );
    expect(describeChange({ op: "set_purifier", level: "good" }, "en")).toBe(
      "Use a good HEPA purifier at home",
    );
    expect(describeChange({ op: "set_cooking", fuel: "biomass" }, "en")).toBe(
      "Cook with wood or cow-dung fuel",
    );
    expect(describeChange({ op: "set_range_hood", value: true }, "en")).toBe(
      "Run a hood or exhaust while cooking",
    );
    expect(describeChange({ op: "set_range_hood", value: false }, "en")).toBe(
      "No hood in the kitchen",
    );
    expect(describeChange({ op: "set_outdoor_exercise", value: false }, "en")).toBe(
      "Exercise indoors instead",
    );
  });

  it("says each change in Hindi", () => {
    expect(describeChange({ op: "set_commute_mode", mode: "wfh" }, "hi")).toBe(
      "आने-जाने का साधन: घर से काम",
    );
    expect(describeChange({ op: "set_purifier", level: "budget" }, "hi")).toBe(
      "घर में सस्ता प्यूरीफायर",
    );
    expect(describeChange({ op: "set_cooking", fuel: "induction" }, "hi")).toBe(
      "खाना पकाने का ईंधन: इंडक्शन",
    );
    expect(describeChange({ op: "set_outdoor_exercise", value: true }, "hi")).toBe(
      "बाहर कसरत जारी रखें",
    );
    expect(describeChange({ op: "set_locality", id: "dwarka" }, "hi")).toBe("इलाका बदलें: Dwarka");
  });

  it("uses the raw id for an area it does not know", () => {
    expect(describeChange({ op: "set_locality", id: "atlantis" }, "en")).toBe(
      "Switch area to atlantis",
    );
  });
});
