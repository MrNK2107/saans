/** The household profile, day and plan types, with the zod schemas that validate them. */
import { z } from "zod";

/** Interface languages: English and Hindi. */
export const LANGS = ["en", "hi"] as const;
/** Who a plan is for: one family or a housing community. */
export const AUDIENCES = ["family", "community"] as const;
/** Commute modes the planner knows, from car to working from home. */
export const MODES = [
  "car",
  "two_wheeler",
  "auto",
  "bus",
  "metro",
  "e_rickshaw",
  "walk",
  "cycle",
  "wfh",
] as const;
/** Health conditions that make someone more sensitive to smog. */
export const CONDITIONS = ["asthma", "copd", "heart", "pregnancy", "diabetes"] as const;
/** Main cooking fuels, each with its own indoor emission rate. */
export const COOKING = ["lpg", "png", "induction", "biomass"] as const;
/** Air purifier tiers at home: none, a budget unit, or a good one. */
export const PURIFIERS = ["none", "budget", "good"] as const;
/** Rough home sizes, which set the air volume indoor pollution mixes into. */
export const HOME_SIZES = ["small", "medium", "large"] as const;
/** How children get to school, if there is a school run at all. */
export const SCHOOL_RUNS = ["none", "walk", "vehicle", "school_bus"] as const;

/** An interface language code. */
export type Lang = (typeof LANGS)[number];
/** A commute mode. */
export type Mode = (typeof MODES)[number];
/** A health condition someone in the household has. */
export type Condition = (typeof CONDITIONS)[number];

/** Who is at home and how they live: everything the engine needs to personalise a day. */
export const ProfileSchema = z.object({
  audience: z.enum(AUDIENCES),
  language: z.enum(LANGS),
  locality: z.string().min(1).max(40),
  members: z.object({
    infants: z.number().int().min(0).max(6), // under 5
    children: z.number().int().min(0).max(10), // 5 to 17
    adults: z.number().int().min(0).max(12),
    seniors: z.number().int().min(0).max(6), // 60 and over
  }),
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length),
  commute: z.object({
    mode: z.enum(MODES),
    km: z.number().min(0).max(100), // one way
    daysPerWeek: z.number().int().min(0).max(7),
  }),
  home: z.object({
    size: z.enum(HOME_SIZES),
    cooking: z.enum(COOKING),
    purifier: z.enum(PURIFIERS),
    rangeHood: z.boolean(),
  }),
  lifestyle: z.object({
    outdoorExercise: z.boolean(),
    schoolRun: z.enum(SCHOOL_RUNS),
  }),
  /** For community plans: how many households the committee speaks for. */
  households: z.number().int().min(1).max(5000),
});
/** A validated household profile. */
export type Profile = z.infer<typeof ProfileSchema>;

/** Hourly outdoor readings for one local day (index 0 is 00:00). Always 24 entries. */
export const DaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pm25: z.array(z.number().min(0).max(2000)).length(24),
  pm10: z.array(z.number().min(0).max(3000)).length(24),
  source: z.enum(["live", "sample"]),
});
/** A validated day of hourly PM2.5 and PM10 readings. */
export type Day = z.infer<typeof DaySchema>;

/** CPCB AQI categories, ordered from cleanest to worst. */
export const CATEGORIES = [
  "good",
  "satisfactory",
  "moderate",
  "poor",
  "very_poor",
  "severe",
] as const;
/** A CPCB AQI category. */
export type Category = (typeof CATEGORIES)[number];

/** Text in both interface languages. */
export type Localized = { en: string; hi: string };

/** Household used before anything is saved: a family of four in Anand Vihar commuting by two-wheeler. */
export const DEFAULT_PROFILE: Profile = {
  audience: "family",
  language: "en",
  locality: "anand-vihar",
  members: { infants: 0, children: 1, adults: 2, seniors: 1 },
  conditions: [],
  commute: { mode: "two_wheeler", km: 12, daysPerWeek: 5 },
  home: { size: "medium", cooking: "lpg", purifier: "none", rangeHood: false },
  lifestyle: { outdoorExercise: true, schoolRun: "vehicle" },
  households: 1,
};
