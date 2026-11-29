/** Tests for the typed API client: request shape, successful replies, server errors and empty bodies. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE } from "@/core/types";
import { ApiError, fetchNarrative, fetchPlan, sendChat } from "./api";

/** Stubs fetch with one reply and returns the mock so the request can be inspected. */
function serve(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("posts the profile as JSON to the plan route and returns the reply", async () => {
    const fetchMock = serve(json({ plan: { date: "2026-11-17" }, notice: "Typical day" }));
    const controller = new AbortController();
    const reply = await fetchPlan(DEFAULT_PROFILE, controller.signal);
    expect(reply).toEqual({ plan: { date: "2026-11-17" }, notice: "Typical day" });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/plan");
    expect(init).toMatchObject({
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: controller.signal,
    });
    expect(JSON.parse(String(init?.body))).toEqual({ profile: DEFAULT_PROFILE });
  });

  it("asks the narrate route for the summary", async () => {
    const fetchMock = serve(json({ narrative: null, ai: null }));
    await expect(fetchNarrative(DEFAULT_PROFILE)).resolves.toEqual({ narrative: null, ai: null });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/narrate");
  });

  it("sends the conversation to the chat route", async () => {
    const fetchMock = serve(json({ reply: "Hello", changes: [] }));
    const history = [{ role: "user" as const, text: "Hi" }];
    await expect(sendChat(DEFAULT_PROFILE, history)).resolves.toEqual({
      reply: "Hello",
      changes: [],
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/chat");
    expect(JSON.parse(String(init?.body))).toEqual({ profile: DEFAULT_PROFILE, history });
  });

  it("throws an ApiError carrying the server's message", async () => {
    serve(json({ error: "Too many requests." }, 429));
    const failure = fetchPlan(DEFAULT_PROFILE);
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      name: "ApiError",
      message: "Too many requests.",
    });
  });

  it("falls back to a generic message when the error has no readable body", async () => {
    serve(new Response("<html>bad gateway</html>", { status: 502 }));
    await expect(sendChat(DEFAULT_PROFILE, [])).rejects.toThrow("Something went wrong.");
  });

  it("treats an empty successful reply as an empty object", async () => {
    serve(new Response(null, { status: 204 }));
    await expect(fetchNarrative(DEFAULT_PROFILE)).resolves.toEqual({});
  });
});
