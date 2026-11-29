/** Tests for buildPlan on imperfect input: a day without PM10 readings and an area outside the list. */
import { describe, expect, it } from "vitest";
import { pm25ToAqi } from "./aqi";
import { buildPlan } from "./plan";
import { sampleDay } from "./sample";
import { DEFAULT_PROFILE, type Profile } from "./types";

const winter = sampleDay("2026-11-17", 180);

describe("buildPlan", () => {
  it("scores each hour on PM2.5 alone when the PM10 readings are missing", () => {
    const plan = buildPlan(DEFAULT_PROFILE, { ...winter, pm10: [] });
    plan.hourly.forEach((h) => expect(h.aqi).toBe(pm25ToAqi(h.pm25)));
  });

  it("names an area it does not know by the id the household gave", () => {
    const p: Profile = { ...DEFAULT_PROFILE, locality: "my-village" };
    expect(buildPlan(p, winter).locality).toBe("my-village");
    expect(buildPlan(DEFAULT_PROFILE, winter).locality).toBe("Anand Vihar");
  });

  it("lists the measured actions with the largest impact first", () => {
    const measured = buildPlan(DEFAULT_PROFILE, winter).actions.filter(
      (a) => a.impactPct !== null && a.group !== "commute",
    );
    const impacts = measured.map((a) => a.impactPct ?? 0);
    expect(impacts.length).toBeGreaterThan(1);
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a));
  });
});
