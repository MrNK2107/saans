/** Tests for building the Gemini engine from the environment, with the SDK replaced by a stub. */
import type * as GenAI from "@google/genai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiUnavailable } from "./contracts";
import { DEFAULT_MODELS, geminiEngine, geminiFromEnv } from "./gemini";

const calls = vi.hoisted(() => {
  const keys: string[] = [];
  const models: string[] = [];
  const reply = (model: string): Promise<{ text: string }> =>
    Promise.resolve({ text: `"${model}"` });
  return { keys, models, reply };
});

vi.mock("@google/genai", async (importOriginal) => {
  const real = await importOriginal<typeof GenAI>();
  class GoogleGenAI {
    models: { generateContent: (p: { model: string }) => Promise<{ text: string }> };
    constructor({ apiKey }: { apiKey: string }) {
      calls.keys.push(apiKey);
      this.models = {
        generateContent: (p) => {
          calls.models.push(p.model);
          return calls.reply(p.model);
        },
      };
    }
  }
  return { ...real, GoogleGenAI };
});

const req = { system: "s", prompt: "p", schema: {}, temperature: 0 };

afterEach(() => {
  calls.keys = [];
  calls.models = [];
  calls.reply = (model) => Promise.resolve({ text: `"${model}"` });
});

describe("geminiFromEnv", () => {
  it("uses the GEMINI_MODELS override, trimmed and without blanks", async () => {
    const engine = geminiFromEnv({ GEMINI_API_KEY: "k1", GEMINI_MODELS: " custom-a , ,b " });
    expect(await engine.json(req)).toBe("custom-a");
    expect(calls.keys).toEqual(["k1"]);
    expect(calls.models).toEqual(["custom-a"]);
  });

  it("falls back to the default models when the override is empty", async () => {
    const engine = geminiFromEnv({ GEMINI_API_KEYS: "k1,k2", GEMINI_MODELS: " , " });
    expect(await engine.json(req)).toBe(DEFAULT_MODELS[0]);
    expect(calls.keys).toEqual(["k1", "k2"]);
  });

  it("tries the next model after a timeout", async () => {
    calls.reply = (model) =>
      model === "slow"
        ? Promise.reject(Object.assign(new Error("late"), { name: "TimeoutError" }))
        : Promise.resolve({ text: `"${model}"` });
    const engine = geminiFromEnv({ GEMINI_API_KEY: "k", GEMINI_MODELS: "slow,fast" });
    expect(await engine.json(req)).toBe("fast");
    expect(calls.models).toEqual(["slow", "fast"]);
  });
});

describe("geminiEngine retries", () => {
  it("moves on after an aborted call but gives up when every model fails", async () => {
    const generate = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("stop"), { name: "AbortError" }));
    await expect(geminiEngine(generate, ["a", "b"]).json(req)).rejects.toBeInstanceOf(
      AiUnavailable,
    );
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("does not retry an error that carries no status", async () => {
    const generate = vi.fn().mockRejectedValue("boom");
    await expect(geminiEngine(generate, ["a", "b"]).json(req)).rejects.toBeInstanceOf(
      AiUnavailable,
    );
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("returns empty text and no calls when the model sends neither", async () => {
    const engine = geminiEngine(vi.fn().mockResolvedValue({}), ["a"]);
    expect(await engine.tools({ system: "s", history: [], tools: [], temperature: 0 })).toEqual({
      text: "",
      calls: [],
    });
  });
});

describe("geminiEngine time budget", () => {
  it("stops trying models once too little of the budget is left", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValueOnce(0).mockReturnValueOnce(0);
    clock.mockReturnValue(51_000);
    const generate = vi.fn().mockRejectedValue(Object.assign(new Error("busy"), { status: 503 }));
    await expect(geminiEngine(generate, ["a", "b"]).json(req)).rejects.toBeInstanceOf(
      AiUnavailable,
    );
    expect(generate).toHaveBeenCalledTimes(1);
    clock.mockRestore();
  });

  it("returns empty grounded text with no sources when the model sends nothing", async () => {
    const engine = geminiEngine(vi.fn().mockResolvedValue({}), ["a"]);
    const grounded = engine.grounded;
    if (!grounded) throw new Error("expected grounded search");
    expect(await grounded({ prompt: "p" })).toEqual({ text: "", sources: [] });
  });
});
