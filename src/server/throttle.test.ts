/** Tests for the per-client rate limiter. */
import { describe, expect, it, vi } from "vitest";
import { createThrottle, ipOf } from "./throttle";

describe("createThrottle", () => {
  it("allows up to the limit, then blocks with a retry time", () => {
    let t = 0;
    const throttle = createThrottle({ limit: 2, windowMs: 10_000, now: () => t });
    expect(throttle.hit("a").ok).toBe(true);
    expect(throttle.hit("a").ok).toBe(true);
    const blocked = throttle.hit("a");
    expect(blocked).toEqual({ ok: false, retryAfter: 10 });
    t = 4_000;
    expect(throttle.hit("a")).toEqual({ ok: false, retryAfter: 6 });
  });

  it("resets after the window", () => {
    let t = 0;
    const throttle = createThrottle({ limit: 1, windowMs: 1_000, now: () => t });
    throttle.hit("a");
    t = 1_000;
    expect(throttle.hit("a").ok).toBe(true);
  });

  it("counts clients separately", () => {
    const throttle = createThrottle({ limit: 1, windowMs: 1_000 });
    throttle.hit("a");
    expect(throttle.hit("b").ok).toBe(true);
  });
});

describe("createThrottle scale", () => {
  it("multiplies the limit, e.g. for end-to-end test runs from one address", () => {
    const throttle = createThrottle({ limit: 1, windowMs: 1_000, scale: 3 });
    expect([throttle.hit("a").ok, throttle.hit("a").ok, throttle.hit("a").ok]).toEqual([
      true,
      true,
      true,
    ]);
    expect(throttle.hit("a").ok).toBe(false);
  });
});

describe("ipOf", () => {
  it("takes the address appended by the Google front end, not one the client supplied", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "6.6.6.6, 1.2.3.4" } });
    expect(ipOf(req)).toBe("1.2.3.4");
  });
  it("falls back when no address is known", () => {
    expect(ipOf(new Request("http://x"))).toBe("unknown");
  });
});

describe("createThrottle pruning", () => {
  it("drops expired clients once it tracks many, keeping those still inside their window", () => {
    let t = 0;
    const throttle = createThrottle({ limit: 1, windowMs: 1_000, scale: 1, now: () => t });
    for (let i = 0; i <= 5_000; i++) throttle.hit(`old-${i}`);
    t = 500;
    throttle.hit("recent");
    t = 1_000;
    expect(throttle.hit("newcomer").ok).toBe(true);
    expect(throttle.hit("recent")).toEqual({ ok: false, retryAfter: 1 });
    expect(throttle.hit("old-0").ok).toBe(true);
  });

  it("reads RATE_LIMIT_SCALE, ignoring values that are not a positive number", () => {
    const allowed = (scale: string) => {
      vi.stubEnv("RATE_LIMIT_SCALE", scale);
      const throttle = createThrottle({ limit: 1, windowMs: 1_000, now: () => 0 });
      vi.unstubAllEnvs();
      let n = 0;
      while (throttle.hit("a").ok) n++;
      return n;
    };
    expect(allowed("2")).toBe(2);
    expect(allowed("nope")).toBe(1);
    expect(allowed("0.5")).toBe(1);
  });
});
