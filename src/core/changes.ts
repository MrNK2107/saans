/** The household changes the assistant may propose: their schema, how to apply them, and how to describe them. */
import { z } from "zod";
import {
  COOKING,
  MODES,
  PURIFIERS,
  ProfileSchema,
  type Lang,
  type Localized,
  type Mode,
  type Profile,
} from "./types";
import { findLocality } from "./localities";

/** The few things the assistant may propose to change about a household. Nothing else is allowed. */
export const ChangeSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("set_commute_mode"), mode: z.enum(MODES) }),
  z.object({ op: z.literal("set_purifier"), level: z.enum(PURIFIERS) }),
  z.object({ op: z.literal("set_cooking"), fuel: z.enum(COOKING) }),
  z.object({ op: z.literal("set_range_hood"), value: z.boolean() }),
  z.object({ op: z.literal("set_outdoor_exercise"), value: z.boolean() }),
  z.object({ op: z.literal("set_locality"), id: z.string().min(1).max(40) }),
]);
/** One proposed change, validated against `ChangeSchema`. */
export type Change = z.infer<typeof ChangeSchema>;

/** Days a week assumed when someone starts commuting again after working from home. */
const DEFAULT_COMMUTE_DAYS = 5;

/** Sets the commute mode and keeps the commuting days consistent with it. */
function setCommuteMode(next: Profile, mode: Mode): void {
  next.commute.mode = mode;
  if (mode === "wfh") next.commute.daysPerWeek = 0;
  else if (next.commute.daysPerWeek === 0) next.commute.daysPerWeek = DEFAULT_COMMUTE_DAYS;
}

/** Writes the change into a draft profile; returns false when the change names something unknown. */
function mutate(next: Profile, change: Change): boolean {
  switch (change.op) {
    case "set_commute_mode":
      setCommuteMode(next, change.mode);
      return true;
    case "set_purifier":
      next.home.purifier = change.level;
      return true;
    case "set_cooking":
      next.home.cooking = change.fuel;
      return true;
    case "set_range_hood":
      next.home.rangeHood = change.value;
      return true;
    case "set_outdoor_exercise":
      next.lifestyle.outdoorExercise = change.value;
      return true;
    case "set_locality":
      next.locality = change.id;
      return findLocality(change.id) !== undefined;
  }
}

/** Applies a change and re-validates the whole profile; returns null if it would be invalid. */
export function applyChange(profile: Profile, change: Change): Profile | null {
  const next: Profile = structuredClone(profile);
  if (!mutate(next, change)) return null;
  const parsed = ProfileSchema.safeParse(next);
  return parsed.success ? parsed.data : null;
}

const WORDS: Record<string, Record<Lang, string>> = {
  car: { en: "car", hi: "कार" },
  two_wheeler: { en: "two-wheeler", hi: "दोपहिया" },
  auto: { en: "auto-rickshaw", hi: "ऑटो" },
  bus: { en: "bus", hi: "बस" },
  metro: { en: "metro", hi: "मेट्रो" },
  e_rickshaw: { en: "e-rickshaw", hi: "ई-रिक्शा" },
  walk: { en: "walking", hi: "पैदल" },
  cycle: { en: "cycling", hi: "साइकिल" },
  wfh: { en: "working from home", hi: "घर से काम" },
  none: { en: "no purifier", hi: "कोई प्यूरीफायर नहीं" },
  budget: { en: "a budget purifier", hi: "सस्ता प्यूरीफायर" },
  good: { en: "a good HEPA purifier", hi: "अच्छा HEPA प्यूरीफायर" },
  lpg: { en: "LPG", hi: "एलपीजी" },
  png: { en: "piped gas", hi: "पाइप गैस" },
  induction: { en: "induction", hi: "इंडक्शन" },
  biomass: { en: "wood or cow-dung fuel", hi: "लकड़ी या उपले" },
};

/** The everyday word for a mode, purifier class or fuel; falls back to the key itself. */
export const word = (key: string, lang: Lang): string => WORDS[key]?.[lang] ?? key;

/** Both languages' words for one key. */
const words = (key: string): Localized => ({ en: word(key, "en"), hi: word(key, "hi") });

/** Fixed sentences for the on/off changes, keyed by the new value. */
const HOOD_TEXT: Record<`${boolean}`, Localized> = {
  true: { en: "Run a hood or exhaust while cooking", hi: "खाना बनाते समय चिमनी या एग्ज़ॉस्ट चलाएँ" },
  false: { en: "No hood in the kitchen", hi: "रसोई में चिमनी नहीं" },
};
const EXERCISE_TEXT: Record<`${boolean}`, Localized> = {
  true: { en: "Keep exercising outdoors", hi: "बाहर कसरत जारी रखें" },
  false: { en: "Exercise indoors instead", hi: "कसरत घर के अंदर करें" },
};

/** The sentence for a change in every language. */
function sentences(change: Change): Localized {
  switch (change.op) {
    case "set_commute_mode": {
      const w = words(change.mode);
      return { en: `Commute by ${w.en}`, hi: `आने-जाने का साधन: ${w.hi}` };
    }
    case "set_purifier": {
      const w = words(change.level);
      return { en: `Use ${w.en} at home`, hi: `घर में ${w.hi}` };
    }
    case "set_cooking": {
      const w = words(change.fuel);
      return { en: `Cook with ${w.en}`, hi: `खाना पकाने का ईंधन: ${w.hi}` };
    }
    case "set_range_hood":
      return HOOD_TEXT[`${change.value}`];
    case "set_outdoor_exercise":
      return EXERCISE_TEXT[`${change.value}`];
    case "set_locality": {
      const name = findLocality(change.id)?.name ?? change.id;
      return { en: `Switch area to ${name}`, hi: `इलाका बदलें: ${name}` };
    }
  }
}

/** One plain sentence saying what the change does, shown before the person approves it. */
export function describeChange(change: Change, lang: Lang): string {
  return sentences(change)[lang];
}
