/** Typed client for the plan, narrate and chat API routes. */
import type { Change } from "@/core/changes";
import type { Plan } from "@/core/plan";
import type { Narrative, Turn } from "@/ai/contracts";
import type { Profile } from "@/core/types";

/** Reply from /api/plan: the computed plan, plus a notice when sample data stood in for live data. */
export interface PlanResponse {
  plan: Plan;
  notice?: string;
}

/** Reply from /api/narrate: the narrative and the AI that wrote it, both null when none could. */
export interface NarrateResponse {
  narrative: Narrative | null;
  ai: string | null;
}

/** Reply from /api/chat: the answer and any proposed changes, each with readable text. */
export interface ChatResponse {
  reply: string;
  changes: { change: Change; text: string }[];
}

/** An API call failed; the message comes from the server and is safe to show. */
export class ApiError extends Error {
  override name = "ApiError";
}

async function post<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong.");
  return data as T;
}

/** Requests today's computed plan for the household. */
export const fetchPlan = (profile: Profile, signal?: AbortSignal) =>
  post<PlanResponse>("/api/plan", { profile }, signal);

/** Requests the AI-written headline and action reasons for the household's plan. */
export const fetchNarrative = (profile: Profile, signal?: AbortSignal) =>
  post<NarrateResponse>("/api/narrate", { profile }, signal);

/** Sends the conversation so far; returns the assistant's reply and proposed changes. */
export const sendChat = (profile: Profile, history: Turn[], signal?: AbortSignal) =>
  post<ChatResponse>("/api/chat", { profile, history }, signal);
