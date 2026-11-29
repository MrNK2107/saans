# Problem Statement Alignment

**Challenge 6, Urban Air Quality Assistant:** a GenAI-powered assistant that helps families and
communities navigate severe winter smog and urban air pollution, with low-emission routines, indoor air
quality hacks and sustainable alternatives tailored to their location and lifestyle, and a clear view of
the impact of each choice.

This page maps every part of that statement to the code that delivers it and the test that proves it.

## Requirement traceability

| #   | Requirement in the statement            | How Saans meets it                                                                                                                                                                                                                   | Code                                                                                                                                       | Proof                                                                                            |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| R1  | **GenAI-powered assistant**             | Gemini writes the day's headline, orders the actions and explains why each fits this household. "Ask Saans" answers questions in English or Hindi and proposes changes to the household, which apply only after the person approves. | [`ai/assistant.ts`](src/ai/assistant.ts), [`ai/gemini.ts`](src/ai/gemini.ts), [`ai/tools.ts`](src/ai/tools.ts)                             | [`assistant.test.ts`](src/ai/assistant.test.ts), [`engines.test.ts`](src/ai/engines.test.ts)     |
| R2  | **Families and communities**            | The household picks "my family" or "a housing society or community". Community mode adds a shared clean-air room, a carpool roster and a no-burning pledge, with the effect scaled to the number of homes.                           | [`core/catalog.ts`](src/core/catalog.ts), [`core/actions.ts`](src/core/actions.ts)                                                         | [`core.test.ts`](src/core/core.test.ts) (community actions appear only for committees)           |
| R3  | **Severe winter smog, urban pollution** | Today's hourly PM2.5 and PM10 for the neighbourhood (Open-Meteo / Copernicus CAMS) become the official **CPCB National AQI**, its category and the matching **GRAP** stage range.                                                    | [`server/air.ts`](src/server/air.ts), [`core/aqi.ts`](src/core/aqi.ts), [`core/grap.ts`](src/core/grap.ts)                                 | [`core.test.ts`](src/core/core.test.ts) (CPCB band edges, monotonic AQI)                         |
| R4  | **Low-emission routines**               | The day is cut into eight three-hour bands, each marked Sleep, Best, Careful or Stay in, so a family can see when to step out and when to stay in. Exercise time and window opening are picked by simulating the options.            | [`core/bands.ts`](src/core/bands.ts), [`core/plan.ts`](src/core/plan.ts), [`ui/plan/BandGrid.tsx`](src/ui/plan/BandGrid.tsx)               | [`bands.test.ts`](src/core/bands.test.ts)                                                        |
| R5  | **Indoor air quality hacks**            | A one-zone indoor mass-balance model covers windows, purifier (none, budget or good), cooking fuel and air changes. Windows are advised only when the cleanest hour is clean enough to help.                                         | [`core/exposure.ts`](src/core/exposure.ts), [`core/catalog.ts`](src/core/catalog.ts)                                                       | [`core.test.ts`](src/core/core.test.ts) (purifier > budget purifier > none; biomass > induction) |
| R6  | **Sustainable alternatives**            | Car, auto and two-wheeler trips are compared with metro, e-rickshaw, bus, walking and cycling. A greener mode is **never** suggested if it would raise the traveller's smog dose, so cycling is dropped in a severe spell.           | [`core/actions.ts`](src/core/actions.ts), [`core/emissions.ts`](src/core/emissions.ts)                                                     | [`core.test.ts`](src/core/core.test.ts) (cycling in smog raises dose and is not recommended)     |
| R7  | **Tailored to location**                | The neighbourhood picks the grid point for live air data. The plan, bands and AQI are specific to that point and that day.                                                                                                           | [`core/localities.ts`](src/core/localities.ts), [`server/air.ts`](src/server/air.ts)                                                       | [`routes.test.ts`](src/app/api/routes.test.ts)                                                   |
| R8  | **Tailored to lifestyle**               | Who lives at home (children, elders, health conditions), how they travel, whether they work from home, kitchen fuel and purifier all change the plan. Someone working from home gets no commute advice.                              | [`core/types.ts`](src/core/types.ts), [`core/plan.ts`](src/core/plan.ts)                                                                   | [`core.test.ts`](src/core/core.test.ts), [`catalog.test.ts`](src/core/catalog.test.ts)           |
| R9  | **Clear impact metrics**                | Every suggestion carries its computed effect, such as "about 59% less PM2.5 breathed in a day" or "51.6 kg less CO2 a month", with before and after shown for the person who travels and the person who stays home.                  | [`core/exposure.ts`](src/core/exposure.ts), [`core/emissions.ts`](src/core/emissions.ts), [`ui/plan/Outcome.tsx`](src/ui/plan/Outcome.tsx) | [`core.test.ts`](src/core/core.test.ts)                                                          |
| R10 | **Usable by real families**             | English and Hindi, mobile first, works without sign-in, works without AI, works offline from live data with a labelled sample day. Optional Google or email sign-in syncs the household across devices.                              | [`i18n/`](src/i18n), [`store/`](src/store)                                                                                                 | [`e2e/flow.spec.ts`](e2e/flow.spec.ts), [`e2e/a11y.spec.ts`](e2e/a11y.spec.ts)                   |

## Why the numbers can be trusted

**Code decides, AI explains.** Every figure a person sees, from AQI and exposure to percentages and CO2,
comes from deterministic, tested code in [`src/core/`](src/core). The model receives only the finished
facts and writes words around them. Any action it names that is not in the computed plan is discarded, so
it cannot invent a recommendation or a number. Constants and their sources are listed in
[docs/MODEL.md](docs/MODEL.md).

## User journey

1. **Three questions:** area, who is at home, how they travel ([`QuickSetup.tsx`](src/ui/plan/QuickSetup.tsx)).
2. **One Today screen:** the air right now, eight three-hour bands with the best time to go out, and the
   actions that help, each with its impact ([`PlanApp.tsx`](src/ui/plan/PlanApp.tsx)).
3. **Ask Saans:** questions in plain language; proposed changes are described in words and applied only
   after approval, which recomputes the plan ([`Assistant.tsx`](src/ui/plan/Assistant.tsx)).

## Honest limits

- Air data is a ~11 km model grid, not a street monitor. Live and sample data are labelled.
- Exposure figures are planning estimates. The ordering of actions is robust; exact percentages depend on
  the stated constants.
- Individual action cannot clean a city's air. Saans says so and focuses on what a household breathes and
  emits.
- Not medical advice. The app never diagnoses or names medicines.
