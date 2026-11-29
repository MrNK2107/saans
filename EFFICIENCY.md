# Efficiency

Saans runs on a phone on a slow connection, and every model call costs quota. These are the choices that
keep it fast and cheap, with the file that implements each.

## The plan never waits for a model

| Step                | Cost                                  | Where                                                      |
| ------------------- | ------------------------------------- | ---------------------------------------------------------- |
| `POST /api/plan`    | Pure computation, no model call       | [`app/api/plan/route.ts`](src/app/api/plan/route.ts)       |
| `POST /api/narrate` | One model call, requested in parallel | [`app/api/narrate/route.ts`](src/app/api/narrate/route.ts) |
| `POST /api/chat`    | One model call, only when asked       | [`app/api/chat/route.ts`](src/app/api/chat/route.ts)       |

The computed plan arrives first and renders at once. The narrative arrives later and fills in. With a slow
local model (about 30 s per answer) the plan still appeared instantly, so a slow or absent model cannot block
the page.

## Caching

| What                           | Lifetime   | Key                             | Where                                                                             |
| ------------------------------ | ---------- | ------------------------------- | --------------------------------------------------------------------------------- |
| Hourly air data per grid point | 15 minutes | neighbourhood grid point        | [`server/air.ts`](src/server/air.ts)                                              |
| Model narrative                | 20 minutes | date, data source and household | [`server/memo.ts`](src/server/memo.ts), [`narrate`](src/app/api/narrate/route.ts) |

`createMemo` is a bounded map with expiry: it holds a fixed maximum number of entries (100 for air data) and
evicts the oldest first, so memory stays flat under load.

## Model calls

- **Small, structured prompts.** The model receives only the finished facts in tagged blocks, never the raw
  hourly series, so prompts stay short ([`ai/prompts.ts`](src/ai/prompts.ts)).
- **Structured output.** Responses use a JSON schema and are parsed once with zod, so no retries are spent
  on reformatting ([`ai/contracts.ts`](src/ai/contracts.ts)).
- **Fast model first.** `gemini-3.5-flash` with `flash-lite` as fallback, a hard time budget per call, and key
  rotation on a quota error ([`ai/gemini.ts`](src/ai/gemini.ts)).
- **Rate limits** on every route stop accidental loops from burning quota ([`server/throttle.ts`](src/server/throttle.ts)).

## Algorithms

All of the core is linear in the size of the day. A plan is built from 24 hourly values and a fixed list of
candidate actions, so each request does a few hundred arithmetic steps:

| Function               | Work                                             | Complexity      |
| ---------------------- | ------------------------------------------------ | --------------- |
| CPCB AQI               | one lookup in a 7-entry band table per pollutant | O(1)            |
| Indoor exposure        | one pass over 24 hours                           | O(24)           |
| Action evaluation      | one exposure pass per candidate action           | O(actions × 24) |
| Eight three-hour bands | one pass over 24 hours                           | O(24)           |

No sorting of unbounded data, no network calls inside loops, and no work repeated between the plan and the
narrative beyond rebuilding the same small plan on the server (which is cheaper than trusting a client copy).

## Front end

- **Small dependency set.** Next.js, React, zod, Firebase and the Gemini SDK. No chart, animation, 3D, date or
  CSS-in-JS libraries ([`package.json`](package.json)).
- **Charts are plain SVG** drawn from attributes, so they cost no library and need no inline styles under the
  strict CSP ([`ui/plan/AirNow.tsx`](src/ui/plan/AirNow.tsx)).
- **Firebase loads lazily.** Auth and Firestore are pulled in with dynamic `import()` only when someone uses
  the sign-in button, so most visitors never download them ([`store/firebase.ts`](src/store/firebase.ts),
  [`store/auth.ts`](src/store/auth.ts)).
- **Local first.** The household is read from `localStorage` on load, so returning visitors skip setup and
  no network round trip is needed to show their plan's inputs ([`store/local.ts`](src/store/local.ts)).
- **Server components where possible.** Only interactive parts are client components.
- **No layout shift from fonts.** Fonts are self-hosted through `next/font` with Latin and Devanagari subsets.

## Repository

The repository is small (well under the 10 MB limit): no media, no generated files, no vendored code.
`.gitignore` excludes build output, coverage and reports.
