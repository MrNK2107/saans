# Code Quality

How the code is organised, the rules it is held to, and where each rule is enforced. Every rule on this
page is checked by a tool or a test in CI ([`ci.yml`](.github/workflows/ci.yml)), not by convention alone.

## At a glance

| Measure                                  | Value                                              |
| ---------------------------------------- | -------------------------------------------------- |
| Production modules                       | 92, median 1.8 KB, largest 153 code lines          |
| Functions                                | at most 60 lines, cyclomatic complexity at most 10 |
| `any`, `@ts-ignore`, non-null `!`, casts | none (only `as const`)                             |
| `eslint-disable`, TODO / FIXME comments  | none                                               |
| ESLint warnings allowed                  | 0                                                  |
| Modules without a header comment         | 0, checked by a test                               |
| Exports without a doc comment            | 0, checked by a test                               |

## Layers

Each layer may import only from the layers below it.
[`conventions.test.ts`](src/quality/conventions.test.ts) parses every import and fails on a violation.

| Layer  | Directory                                  | Job                                                                                       | May not import                             |
| ------ | ------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------ |
| Core   | [`src/core/`](src/core)                    | CPCB AQI, GRAP, the exposure model, the action planner, CO2, advice text, allowed changes | React, Next, Firebase, AI, any layer above |
| i18n   | [`src/i18n/`](src/i18n)                    | Typed English and Hindi dictionaries                                                      | React, Next, any layer above               |
| AI     | [`src/ai/`](src/ai)                        | The provider contract, prompts, tool schemas, Gemini, Ollama and mock engines             | React, Next, Firebase, server, store, UI   |
| Server | [`src/server/`](src/server)                | Request guard, rate limiter, cache, CSP, air data client                                  | React, Firebase, store, UI                 |
| Store  | [`src/store/`](src/store)                  | Validated local persistence, lazy Firebase auth and sync                                  | AI, server, UI                             |
| UI     | [`src/ui/`](src/ui), [`src/app/`](src/app) | Accessible components, hooks and routes                                                   | (top layer)                                |

`src/core/` has no framework or AI imports, so the whole decision engine runs and is tested without a
browser, a server or a model.

## Design principles, with the files that apply them

| Principle                 | How it is applied                                                                                                                                                                                                              | Files                                                                                                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Single responsibility** | Each module has one job, stated in its first line. Actions are split by domain (home, routine, travel); the exposure model's constants and types sit apart from its maths; each form fieldset and each hook is its own module. | [`home-actions.ts`](src/core/home-actions.ts), [`routine-actions.ts`](src/core/routine-actions.ts), [`travel-actions.ts`](src/core/travel-actions.ts), [`exposure-constants.ts`](src/core/exposure-constants.ts), [`useAssistant.ts`](src/ui/plan/useAssistant.ts) |
| **Open/closed**           | New behaviour is a new table entry. Greener commute modes, the changes the assistant may propose, sign-in error messages and the advice text are all data, so adding one does not touch the code that reads them.              | [`travel-actions.ts`](src/core/travel-actions.ts), [`changes.ts`](src/core/changes.ts), [`tools.ts`](src/ai/tools.ts), [`errors.ts`](src/ui/auth/errors.ts), [`advice-daily.ts`](src/core/advice-daily.ts)                                                         |
| **Liskov substitution**   | Gemini and Ollama implement one `Engine` contract with the assistant logic shared on top; the deterministic mock implements the same `AiProvider` the routes use. Any of them can be swapped in without other code noticing.   | [`contracts.ts`](src/ai/contracts.ts), [`gemini.ts`](src/ai/gemini.ts), [`ollama.ts`](src/ai/ollama.ts), [`mock.ts`](src/ai/mock.ts), [`engines.test.ts`](src/ai/engines.test.ts)                                                                                  |
| **Interface segregation** | Hooks return only what their component uses. Form fieldsets receive a narrow draft-and-update prop, not the whole app state. Each API route receives only its own validated body.                                              | [`useProfileDraft.ts`](src/ui/plan/useProfileDraft.ts), [`schemas.ts`](src/server/schemas.ts), [`guard.ts`](src/server/guard.ts)                                                                                                                                   |
| **Dependency inversion**  | Engines are chosen once from the environment in one place. Clocks and caches are passed in, so tests control time.                                                                                                             | [`provider.ts`](src/ai/provider.ts), [`memo.ts`](src/server/memo.ts), [`throttle.ts`](src/server/throttle.ts)                                                                                                                                                      |
| **Pure core**             | The planner is a set of pure functions from a validated profile and a day to a plan. No I/O, no globals, no randomness, so the same inputs always give the same plan.                                                          | [`plan.ts`](src/core/plan.ts), [`exposure.ts`](src/core/exposure.ts), [`aqi.ts`](src/core/aqi.ts)                                                                                                                                                                  |
| **Validate at the edge**  | Every outside input (request bodies, saved local data, Firestore documents, upstream air data, model output) is parsed with zod once at the boundary. Inner code receives typed, trusted values.                               | [`types.ts`](src/core/types.ts), [`schemas.ts`](src/server/schemas.ts), [`local.ts`](src/store/local.ts), [`air.ts`](src/server/air.ts), [`contracts.ts`](src/ai/contracts.ts)                                                                                     |

## Limits enforced by lint

From [`eslint.config.mjs`](eslint.config.mjs), with `--max-warnings=0`:

| Rule                                          | Limit                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| `max-lines`                                   | 150 code lines per production module (blank lines and comments excluded) |
| `max-lines-per-function`                      | 60 lines                                                                 |
| `complexity`                                  | cyclomatic complexity 10                                                 |
| `max-depth`                                   | 3                                                                        |
| `max-params`                                  | 4 (more becomes an options object)                                       |
| `max-nested-callbacks`                        | 3                                                                        |
| `no-explicit-any`, `no-non-null-assertion`    | forbidden                                                                |
| `ban-ts-comment`                              | no `@ts-ignore` or `@ts-nocheck`                                         |
| `consistent-type-imports`                     | type-only imports are marked                                             |
| `eqeqeq`, `prefer-const`, `no-var`            | required                                                                 |
| `no-console`                                  | only `console.error` and `console.warn`                                  |
| `no-warning-comments`                         | no TODO, FIXME, XXX or HACK                                              |
| Next.js core web vitals and React hooks rules | on, including the React Compiler `react-hooks/refs` check                |

TypeScript runs in `strict` mode with `noUncheckedIndexedAccess` and `noImplicitOverride`
([`tsconfig.json`](tsconfig.json)). Prettier formats everything and CI fails on a difference.

## Conventions enforced by tests

[`conventions.test.ts`](src/quality/conventions.test.ts) reads the source tree and fails unless:

- every module opens with a comment stating its one job;
- every exported function, constant, class, interface and type has a doc comment;
- no layer imports from a layer above it (table above);
- every production module stays under 6.5 KB.

[`hygiene.test.ts`](src/quality/hygiene.test.ts) fails on `any`, `@ts-ignore`, stray console output,
`eval`, inline styles, `dangerouslySetInnerHTML`, an API key read outside server code, a key-shaped string
anywhere in the tree, or a missing required document.

## One source of truth

- **Types come from schemas.** `Profile`, `Day`, `Turn` and the request bodies are `z.infer` of their zod
  schema, so the runtime check and the static type cannot drift apart.
- **Enumerations are `as const` arrays** (`MODES`, `PURIFIERS`, `CONDITIONS` ...) used for the type, the
  schema and the form's options alike.
- **Every string is in the dictionaries.** No user-facing text is hard-coded in components. A test checks
  English and Hindi have identical keys and placeholders.
- **Named constants.** Model constants (air changes, breathing rates, purifier delivery rates, CO2 per km,
  AQI thresholds) are named, sourced in [docs/MODEL.md](docs/MODEL.md) and defined once.

## Error handling

- Expected failures are values, not exceptions: request validation returns a typed result with the HTTP
  status and a message naming the field ([`guard.ts`](src/server/guard.ts)).
- Every outside dependency has a fallback: no model gives the plan alone, no live air gives a labelled
  sample day, blocked storage keeps the household in memory.
- Errors shown to people are plain language and translated; errors never expose internals.

## Workflow

```bash
npm run lint && npm run typecheck && npm run format:check && npm run coverage
```

The same commands run in CI on every push, followed by the Firestore rules tests and the Playwright
end-to-end and accessibility suite. See [CONTRIBUTING.md](CONTRIBUTING.md).
