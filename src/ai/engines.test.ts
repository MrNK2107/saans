/** Tests for the Gemini and Ollama engines and for choosing a provider from the environment. */
import { describe, expect, it, vi } from "vitest";
import { geminiEngine } from "./gemini";
import { ollamaEngine } from "./ollama";
import { AiUnavailable, pickProvider } from "./provider";

const req = { system: "s", prompt: "p", schema: { type: "object" }, temperature: 0.2 };

/** Fails the test loudly when a value it relies on is missing, instead of asserting it exists. */
function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("expected a value");
  return value;
}

describe("geminiEngine", () => {
  it("moves to the next model when one is overloaded", async () => {
    const generate = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("busy"), { status: 503 }))
      .mockResolvedValueOnce({ text: '{"ok":true}' });
    const engine = geminiEngine(generate, ["a", "b"]);
    expect(await engine.json(req)).toEqual({ ok: true });
    expect(generate.mock.calls.map((c) => c[0].model)).toEqual(["a", "b"]);
  });

  it("does not retry other models on a bad request", async () => {
    const generate = vi.fn().mockRejectedValue(Object.assign(new Error("bad"), { status: 400 }));
    await expect(geminiEngine(generate, ["a", "b"]).json(req)).rejects.toBeInstanceOf(
      AiUnavailable,
    );
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("returns function calls and grounding sources", async () => {
    const generate = vi.fn().mockResolvedValue({
      text: "ok",
      functionCalls: [{ name: "toggleTask", args: { id: "t1" } }],
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: "https://a.in/x", title: "A" } },
              { web: { uri: "https://a.in/x", title: "A" } },
              { web: { uri: "javascript:alert(1)", title: "bad" } },
            ],
          },
        },
      ],
    });
    const engine = geminiEngine(generate, ["a"]);
    expect(await engine.tools({ system: "s", history: [], tools: [], temperature: 0 })).toEqual({
      text: "ok",
      calls: [{ name: "toggleTask", args: { id: "t1" } }],
    });
    expect((await must(engine.grounded)({ prompt: "p" })).sources).toEqual([
      { url: "https://a.in/x", title: "A" },
    ]);
  });
});

describe("ollamaEngine", () => {
  const ok = (message: object) =>
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ message }), { status: 200 }));

  it("parses structured JSON content", async () => {
    const fetcher = ok({ content: '{"a":1}' });
    const engine = ollamaEngine({ url: "http://o", model: "gemma4:latest", fetcher });
    expect(await engine.json(req)).toEqual({ a: 1 });
    const body = JSON.parse(must(fetcher.mock.calls[0])[1].body);
    expect(body).toMatchObject({
      model: "gemma4:latest",
      stream: false,
      format: { type: "object" },
    });
  });

  it("returns tool calls", async () => {
    const engine = ollamaEngine({
      url: "http://o",
      model: "m",
      fetcher: ok({
        content: "Done",
        tool_calls: [{ function: { name: "toggleTask", arguments: { id: "t2" } } }],
      }),
    });
    expect(await engine.tools({ system: "s", history: [], tools: [], temperature: 0 })).toEqual({
      text: "Done",
      calls: [{ name: "toggleTask", args: { id: "t2" } }],
    });
  });

  it("reports an unreachable server or prose answer as unavailable", async () => {
    const down = ollamaEngine({
      url: "http://o",
      model: "m",
      fetcher: vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    });
    await expect(down.json(req)).rejects.toBeInstanceOf(AiUnavailable);
    const prose = ollamaEngine({
      url: "http://o",
      model: "m",
      fetcher: ok({ content: "Sure! Here is a plan" }),
    });
    await expect(prose.json(req)).rejects.toBeInstanceOf(AiUnavailable);
  });
});

describe("pickProvider", () => {
  it("chooses by AI_PROVIDER, then by available credentials", () => {
    expect(pickProvider({ AI_PROVIDER: "mock" })?.name).toBe("mock");
    expect(pickProvider({ GEMINI_API_KEY: "k" })?.name).toBe("gemini");
    expect(pickProvider({ OLLAMA_URL: "http://localhost:11434" })?.name).toBe("ollama");
    expect(pickProvider({ AI_PROVIDER: "ollama" })?.name).toBe("ollama");
    expect(pickProvider({})).toBeNull();
  });
});

describe("ollamaEngine requests", () => {
  const respond = (body: unknown, status = 200) =>
    vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it("sends the history and tools, trimming a trailing slash from the address", async () => {
    const fetcher = respond({ message: { content: "Hi" } });
    const engine = ollamaEngine({ url: "http://o/", model: "m", fetcher });
    const tool = { name: "set_cooking", description: "d", parameters: { type: "object" } };
    const out = await engine.tools({
      system: "s",
      history: [
        { role: "user", text: "q" },
        { role: "assistant", text: "a" },
      ],
      tools: [tool],
      temperature: 0.1,
    });
    expect(out).toEqual({ text: "Hi", calls: [] });
    const [url, init] = must(fetcher.mock.calls[0]);
    expect(url).toBe("http://o/api/chat");
    expect(JSON.parse(init.body)).toMatchObject({
      messages: [
        { role: "system", content: "s" },
        { role: "user", content: "q" },
        { role: "assistant", content: "a" },
      ],
      tools: [{ type: "function", function: tool }],
      options: { temperature: 0.1 },
    });
  });

  it("reads an empty answer and a call without a function as blanks", async () => {
    const engine = ollamaEngine({ url: "http://o", model: "m", fetcher: respond({}) });
    expect(await engine.tools({ system: "s", history: [], tools: [], temperature: 0 })).toEqual({
      text: "",
      calls: [],
    });
    const odd = ollamaEngine({
      url: "http://o",
      model: "m",
      fetcher: respond({ message: { tool_calls: [{}] } }),
    });
    expect(await odd.tools({ system: "s", history: [], tools: [], temperature: 0 })).toEqual({
      text: "",
      calls: [{ name: undefined, args: undefined }],
    });
  });

  it("reports a server error as unavailable", async () => {
    const engine = ollamaEngine({ url: "http://o", model: "m", fetcher: respond({}, 500) });
    await expect(engine.json(req)).rejects.toThrow("The local AI model returned an error.");
  });
});
