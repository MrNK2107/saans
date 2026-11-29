# Accessibility

Target: **WCAG 2.2 AA**, verified automatically in CI and by hand. Families using Saans include
grandparents, people more comfortable in Hindi, and people on small phones, so accessibility is part of
the problem, not an extra.

## What is tested, and how

| Check                            | Tool                                                              | Where it runs                                                      |
| -------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| WCAG 2.0, 2.1, 2.2 A and AA      | axe-core (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) | [`e2e/a11y.spec.ts`](e2e/a11y.spec.ts), desktop Chrome and Pixel 7 |
| Skip link is the first tab stop  | Playwright keyboard test                                          | [`e2e/a11y.spec.ts`](e2e/a11y.spec.ts)                             |
| No sideways scrolling on a phone | Playwright, every page at Pixel 7 width                           | [`e2e/a11y.spec.ts`](e2e/a11y.spec.ts)                             |
| Labels, roles and live regions   | Testing Library queries by role and accessible name               | `src/ui/**/*.test.tsx`                                             |
| English and Hindi parity         | Dictionary key and placeholder test                               | [`i18n.test.ts`](src/i18n/i18n.test.ts)                            |

axe audits cover:

- the landing page in English and in Hindi
- the plan page with the hourly table open and an assistant proposal showing
- the plan page in community mode and in Hindi
- the form's error state (an empty household)

One real defect was found and fixed by this suite: the language button's accessible name did not contain
its visible text (WCAG 2.5.3 Label in Name).

## Success criteria and how they are met

| Criterion                                  | How Saans meets it                                                                                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text content                     | The hourly chart is an `img` with a spoken summary, and a real `<table>` sits behind a disclosure.                                                 |
| 1.3.1 Info and relationships               | Landmarks (`header`, `main`, `nav`, `footer`), one `h1` per page, ordered headings, `fieldset` and `legend` for groups.                            |
| 1.4.1 Use of colour                        | AQI categories and band names are always written out. Chart bars add a dashed outline for the dirtiest hours and a solid one for the cleanest.     |
| 1.4.3 / 1.4.11 Contrast                    | Every text pair is at least 5.7:1 and the focus ring 8.6:1 (table below).                                                                          |
| 1.4.10 Reflow                              | Mobile first; no horizontal scroll at 320 CSS px; tested on every page.                                                                            |
| 2.1.1 Keyboard                             | Everything is reachable and operable by keyboard; the household drawer is a native `dialog` with focus handling.                                   |
| 2.4.1 Bypass blocks                        | A skip link leads to `main` and is the first tab stop.                                                                                             |
| 2.4.7 / 2.4.11 Focus visible, not obscured | 3px focus ring with a 2px offset; `scroll-padding-top` keeps focused items clear of the header.                                                    |
| 2.5.3 Label in name                        | Visible text is part of every accessible name (a defect here was found and fixed).                                                                 |
| 2.5.8 Target size                          | Interactive targets are at least 44 by 44 px.                                                                                                      |
| 3.1.1 / 3.1.2 Language                     | `<html lang>` follows the chosen language, and Hindi content carries `lang="hi"` so screen readers switch voice. Fonts cover Latin and Devanagari. |
| 3.3.1 / 3.3.2 Errors and labels            | Every input has a visible label; the empty-household error is announced with `role="alert"` and submit is disabled until it is fixed.              |
| 4.1.3 Status messages                      | Loading, the AI summary arriving and assistant replies are announced through polite live regions.                                                  |

## Measured contrast

Computed with the WCAG 2.x relative-luminance formula from the colour tokens in
[`globals.css`](src/app/globals.css). AA needs 4.5:1 for text and 3:1 for focus indicators.

| Pair                     | Colours                | Ratio  |
| ------------------------ | ---------------------- | ------ |
| Body text                | `#3a1d0d` on `#f7ecd6` | 13.2:1 |
| Body text on panels      | `#3a1d0d` on `#efdfbf` | 11.7:1 |
| Secondary text           | `#6b4a36` on `#f7ecd6` | 6.7:1  |
| Secondary text on panels | `#6b4a36` on `#efdfbf` | 6.0:1  |
| Primary button           | `#ffffff` on `#b3411a` | 5.7:1  |
| Primary button, hover    | `#ffffff` on `#9e3615` | 7.0:1  |
| Links and accents        | `#9e3615` on `#f7ecd6` | 6.0:1  |
| Error text               | `#8a1c13` on `#f7ecd6` | 7.9:1  |
| "Stay in" band           | `#fff7e6` on `#a8281b` | 6.6:1  |
| "Careful" band           | `#3a1d0d` on `#e8a317` | 7.1:1  |
| "Best" band              | `#fff7e6` on `#276b32` | 6.1:1  |
| "Sleep" band             | `#3a1d0d` on `#d9c8a8` | 9.4:1  |
| Text on amber            | `#3a1d0d` on `#f2b35a` | 8.4:1  |
| Focus ring (non-text)    | `#0b3d91` on `#f7ecd6` | 8.6:1  |

## Design decisions

- **Plain language first.** Each band says what to do ("Keep windows shut and stay indoors if you can",
  "A good time to air the home or step out") before it shows numbers.
- **Motion respects the setting.** Entry animations and smooth scrolling run only under
  `prefers-reduced-motion: no-preference`.
- **Print.** Header, assistant, form and tab bar are hidden so the day's plan can be printed for an elder.
- **Text resizes.** Type sizes are almost all in `rem`, and `-webkit-text-size-adjust` keeps phone zoom predictable.

## Limits of this evidence

Automated checks find only part of all accessibility problems. A full screen-reader pass with NVDA and
VoiceOver, and a review of the Hindi copy by a native speaker, are recommended before wider release.
