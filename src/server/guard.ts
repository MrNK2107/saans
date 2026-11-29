/** Shared API route guards: uncached JSON replies, safe error responses and validated request bodies. */
import type { z } from "zod";

const NO_STORE = { "cache-control": "no-store" };
const TOO_LARGE = "That request is too large.";

/** A JSON response that is never cached. */
export function reply(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: NO_STORE });
}

/** An error response whose message is safe to show to the person. */
export function fail(status: number, message: string): Response {
  return reply({ error: message }, status);
}

/** A 429 response that tells the client how many seconds to wait before trying again. */
export function tooMany(retryAfter: number): Response {
  const res = fail(429, "You're going a little fast. Please wait a moment and try again.");
  res.headers.set("retry-after", String(retryAfter));
  return res;
}

/** Either the validated body, or the error response to send back instead. */
export type BodyResult<T> = { ok: true; data: T } | { ok: false; res: Response };

const rejected = (status: number, message: string): { ok: false; res: Response } => ({
  ok: false,
  res: fail(status, message),
});

/** Refuses a request from its headers alone: wrong content type, or a declared size over the limit. */
function checkHeaders(req: Request, maxBytes: number): BodyResult<never> | null {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return rejected(415, "Please send JSON.");
  }
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return rejected(413, TOO_LARGE);
  return null;
}

function parseJson(text: string): BodyResult<unknown> {
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return rejected(400, "The request body isn't valid JSON.");
  }
}

/** Validates parsed JSON, naming only the first invalid field so internals never leak. */
function validate<S extends z.ZodType>(schema: S, raw: unknown): BodyResult<z.infer<S>> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issue = parsed.error.issues[0];
  return rejected(400, `${issue?.path.join(".") || "body"}: ${issue?.message ?? "invalid"}`);
}

/** Checks content type and size, parses JSON and validates it before any work is done. */
export async function readBody<S extends z.ZodType>(
  req: Request,
  schema: S,
  maxBytes = 64_000,
): Promise<BodyResult<z.infer<S>>> {
  const refused = checkHeaders(req, maxBytes);
  if (refused) return refused;
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) return rejected(413, TOO_LARGE);
  const json = parseJson(text);
  return json.ok ? validate(schema, json.data) : json;
}
