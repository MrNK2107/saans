/** Turns actions and air-quality levels into plain-language text in English and Hindi. */
import type { Action, ActionId } from "./action-model";
import { DAILY_ADVICE } from "./advice-daily";
import { SHARED_ADVICE } from "./advice-shared";
import type { AdviceWriter } from "./advice-types";
import type { Category, Lang, Localized } from "./types";

/** Plain-language advice for each action, in English and Hindi, with {placeholders} filled from the plan. */
const CATALOG: Record<ActionId, AdviceWriter> = { ...DAILY_ADVICE, ...SHARED_ADVICE };

/** The title and body of an action's advice in one language. */
export function describeAction(action: Action, lang: Lang): { title: string; body: string } {
  const entry = CATALOG[action.id](action);
  return { title: entry.title[lang], body: entry.body[lang] };
}

/** The measurable benefits of an action, as short phrases for impact chips. */
export function impactChips(action: Action, lang: Lang): string[] {
  const chips: string[] = [];
  if (action.impactPct !== null && action.impactPct > 0) {
    chips.push(
      lang === "hi"
        ? `दिन भर में लगभग ${action.impactPct}% कम PM2.5 साँस में`
        : `about ${action.impactPct}% less PM2.5 breathed in a day`,
    );
  }
  if (action.co2Kg !== null && action.co2Kg > 0) {
    chips.push(
      lang === "hi"
        ? `हर महीने ${action.co2Kg} किग्रा कम CO2`
        : `${action.co2Kg} kg less CO2 a month`,
    );
  }
  return chips;
}

/** Display name of each AQI category. */
export const CATEGORY_LABEL: Record<Category, Localized> = {
  good: { en: "Good", hi: "अच्छी" },
  satisfactory: { en: "Satisfactory", hi: "संतोषजनक" },
  moderate: { en: "Moderate", hi: "मध्यम" },
  poor: { en: "Poor", hi: "ख़राब" },
  very_poor: { en: "Very poor", hi: "बहुत ख़राब" },
  severe: { en: "Severe", hi: "गंभीर" },
};

/** Display name of each GRAP stage range, by stage number. */
export const GRAP_LABEL: Record<number, Localized> = {
  0: { en: "No GRAP stage at this level", hi: "इस स्तर पर कोई GRAP चरण नहीं" },
  1: { en: "GRAP Stage I range", hi: "GRAP चरण I का दायरा" },
  2: { en: "GRAP Stage II range", hi: "GRAP चरण II का दायरा" },
  3: { en: "GRAP Stage III range", hi: "GRAP चरण III का दायरा" },
  4: { en: "GRAP Stage IV range", hi: "GRAP चरण IV का दायरा" },
};
