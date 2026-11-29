/** Tests for translating Engine requests and responses to and from Gemini's shapes. */
import { describe, expect, it } from "vitest";
import { citations, toolParams } from "./gemini-shapes";

describe("toolParams", () => {
  it("maps chat roles to Gemini roles and offers each tool as a function declaration", () => {
    const params = toolParams({
      system: "be calm",
      history: [
        { role: "user", text: "hi" },
        { role: "assistant", text: "hello" },
      ],
      tools: [{ name: "set_purifier", description: "Set it", parameters: { type: "object" } }],
      temperature: 0.3,
    });
    expect(params).toEqual({
      contents: [
        { role: "user", parts: [{ text: "hi" }] },
        { role: "model", parts: [{ text: "hello" }] },
      ],
      config: {
        systemInstruction: "be calm",
        tools: [
          {
            functionDeclarations: [
              {
                name: "set_purifier",
                description: "Set it",
                parametersJsonSchema: { type: "object" },
              },
            ],
          },
        ],
        temperature: 0.3,
      },
    });
  });
});

describe("citations", () => {
  it("returns nothing when the answer was not grounded", () => {
    expect(citations({})).toEqual([]);
    expect(citations({ candidates: [{}] })).toEqual([]);
  });

  it("names an untitled page after its host and skips chunks without a web link", () => {
    expect(
      citations({
        candidates: [
          {
            groundingMetadata: {
              groundingChunks: [{}, { web: {} }, { web: { uri: "https://cpcb.nic.in/aqi" } }],
            },
          },
        ],
      }),
    ).toEqual([{ url: "https://cpcb.nic.in/aqi", title: "cpcb.nic.in" }]);
  });
});
