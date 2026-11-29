/** Translates between the shared Engine requests and the request and response shapes Gemini uses. */
import type { GenerateContentParameters } from "@google/genai";
import type { Engine, Source } from "./contracts";

/** The parts of a generateContent response the app reads. */
export interface GeminiResult {
  text?: string;
  functionCalls?: { name?: string; args?: Record<string, unknown> }[];
  candidates?: {
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
}

/** A generateContent request before the model to try is chosen. */
export type Params = Omit<GenerateContentParameters, "model">;
type ToolRequest = Parameters<Engine["tools"]>[0];

/** Cited pages from a grounded answer: http(s) only, no duplicates. */
export function citations(res: GeminiResult): Source[] {
  const seen = new Set<string>();
  return (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).flatMap(({ web }) => {
    if (!web?.uri || !/^https?:\/\//.test(web.uri) || seen.has(web.uri)) return [];
    seen.add(web.uri);
    return [{ url: web.uri, title: web.title || new URL(web.uri).hostname }];
  });
}

/** The request for a tool-calling turn: chat history in Gemini roles plus function declarations. */
export function toolParams({ system, history, tools, temperature }: ToolRequest): Params {
  return {
    contents: history.map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.text }],
    })),
    config: {
      systemInstruction: system,
      tools: [
        {
          functionDeclarations: tools.map((t) => ({
            name: t.name,
            description: t.description,
            parametersJsonSchema: t.parameters,
          })),
        },
      ],
      temperature,
    },
  };
}
