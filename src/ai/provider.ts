/** Chooses which AI backend the app talks to, based on environment configuration. */
import { createAssistant } from "./assistant";
import type { AiProvider } from "./contracts";
import { geminiFromEnv } from "./gemini";
import { mockProvider } from "./mock";
import { ollamaEngine } from "./ollama";

export * from "./contracts";

type Env = Record<string, string | undefined>;

/** AI_PROVIDER when set; otherwise Gemini when a key is set, then Ollama when a URL is set. */
function chosenBackend(env: Env, hasKey: boolean): string {
  if (env.AI_PROVIDER) return env.AI_PROVIDER;
  if (hasKey) return "gemini";
  return env.OLLAMA_URL ? "ollama" : "";
}

/** A local Ollama server, with sensible defaults for the address and model. */
function ollamaFromEnv(env: Env): AiProvider {
  return createAssistant(
    ollamaEngine({
      url: env.OLLAMA_URL || "http://localhost:11434",
      model: env.OLLAMA_MODEL || "gemma4:latest",
    }),
  );
}

/**
 * Picks the AI backend: AI_PROVIDER wins; otherwise Gemini when a key is set, then a local Ollama
 * server. Returns null when none is configured (the app then explains the plan with built-in text).
 */
export function pickProvider(env: Env = process.env): AiProvider | null {
  const hasKey = Boolean(env.GEMINI_API_KEYS || env.GEMINI_API_KEY);
  const choice = chosenBackend(env, hasKey);
  if (choice === "mock") return mockProvider;
  if (choice === "gemini" && hasKey) return createAssistant(geminiFromEnv(env));
  if (choice === "ollama") return ollamaFromEnv(env);
  return null;
}
