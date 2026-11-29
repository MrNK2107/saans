/** Tests that the AI routes turn model failures into plain 503 and 502 answers. */
// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE } from "@/core/types";
import { POST as chat } from "./chat/route";
import { POST as narrate } from "./narrate/route";

const post = (body: unknown, ip: string) =>
  new Request("http://x/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

const history = [{ role: "user", text: "How is the air?" }];

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "ollama");
  vi.stubEnv("OLLAMA_URL", "http://localhost:1");
  vi.stubEnv("AIR_SOURCE", "sample");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** The local model answers 200 with a body that is not JSON: an unexpected fault, not an outage. */
const garbled = () => vi.stubGlobal("fetch", async () => new Response("<html>", { status: 200 }));
const offline = () =>
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("fetch failed");
  });

describe("/api/chat failures", () => {
  it("reports an unreachable model as unavailable", async () => {
    offline();
    const res = await chat(post({ profile: DEFAULT_PROFILE, history }, "10.0.0.1"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/Ollama/);
  });

  it("hides an unexpected fault behind a generic message", async () => {
    garbled();
    const res = await chat(post({ profile: DEFAULT_PROFILE, history }, "10.0.0.2"));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "The assistant hit a problem. Please try again." });
  });
});

describe("/api/narrate failures", () => {
  it("hides an unexpected fault behind a generic message and does not cache it", async () => {
    garbled();
    const profile = { ...DEFAULT_PROFILE, locality: "okhla" };
    const res = await narrate(post({ profile }, "10.0.0.3"));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "The assistant hit a problem. Please try again." });
    expect((await narrate(post({ profile }, "10.0.0.3"))).status).toBe(502);
  });
});

describe("/api/chat rate limit", () => {
  it("slows down a client that sends too many questions", async () => {
    offline();
    let last = 0;
    for (let i = 0; i < 21; i++)
      last = (await chat(post({ profile: DEFAULT_PROFILE, history }, "10.0.0.9"))).status;
    expect(last).toBe(429);
  });
});
