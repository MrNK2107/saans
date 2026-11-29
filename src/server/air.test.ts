/** Tests for filling gaps in, caching and validating a live day of hourly air readings. */
import { describe, expect, it, vi } from "vitest";
import { liveDay } from "./air";

const hours = (v: number | null) => Array.from({ length: 24 }, (): number | null => v);
const answer = (pm25: (number | null)[], pm10: (number | null)[] = hours(150)) =>
  vi.fn(async () => new Response(JSON.stringify({ hourly: { pm2_5: pm25, pm10 } })));

describe("liveDay", () => {
  it("fills missing first and last hours from the nearest reading", async () => {
    const pm = hours(100);
    pm[0] = null;
    pm[1] = 90;
    pm[22] = 110;
    pm[23] = null;
    const day = await liveDay("rohini", "2026-12-01", answer(pm));
    expect(day?.pm25[0]).toBe(90);
    expect(day?.pm25[23]).toBe(110);
  });

  it("serves a repeat request for the same place and day from its cache", async () => {
    const fetcher = answer(hours(120));
    const first = await liveDay("saket", "2026-12-02", fetcher);
    const second = await liveDay("saket", "2026-12-02", fetcher);
    expect(second).toEqual(first);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects readings outside a physically plausible range", async () => {
    expect(await liveDay("dwarka", "2026-12-03", answer(hours(5_000)))).toBeNull();
  });
});
