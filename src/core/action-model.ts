/** Shared vocabulary and scoring helpers for every recommended action. */
import { cleanestWindow } from "./aqi";
import { baselineBehaviour, exposure, reduction, type Behaviour, type PersonaId } from "./exposure";
import type { Day, Mode, Profile } from "./types";

/** Every action the plan can recommend, in catalogue order. */
export const ACTION_IDS = [
  "purifier",
  "windows",
  "mask",
  "exercise",
  "hood",
  "cooking_fuel",
  "commute_switch",
  "protect_sensitive",
  "school_run",
  "clean_air_room",
  "carpool",
  "no_burning",
] as const;
/** Identifier of one recommended action. */
export type ActionId = (typeof ACTION_IDS)[number];
/** Section of the plan an action is listed under. */
export type Group = "indoor" | "routine" | "commute" | "community";
/** Rough price of following an action. */
export type Cost = "free" | "low" | "medium";

/** One recommendation, with its measured benefit and the values its advice text needs. */
export interface Action {
  id: ActionId;
  group: Group;
  cost: Cost;
  /** Percentage by which this action lowers the PM2.5 the person inhales in a day, when it can be measured. */
  impactPct: number | null;
  /** Kilograms of CO2 saved per month, when it applies. */
  co2Kg: number | null;
  /** Values the written advice fills in (hours, modes, counts). */
  params: Record<string, string | number>;
}

/** Everything an action builder needs to know about the household and the day. */
export interface Context {
  profile: Profile;
  day: Day;
  personas: PersonaId[];
  /** Persona that sees the largest benefit from home-based changes. */
  home: PersonaId;
  /** Persona used for outings and exercise. */
  mover: PersonaId;
  meanAqi: number;
  sensitive: boolean;
}

/** Smallest dose reduction (percent) worth recommending. */
export const MIN_GAIN = 3;
/** Travel modes that leave the traveller breathing roadside air directly. */
export const OPEN_MODES: readonly Mode[] = [
  "two_wheeler",
  "auto",
  "e_rickshaw",
  "bus",
  "walk",
  "cycle",
];

/** Daily inhaled PM2.5 for one persona under one behaviour. */
export const dose = (c: Context, b: Behaviour, persona: PersonaId): number =>
  exposure(c.day, c.profile, b, persona).dose;

/** Evaluates one behaviour change against today's habits for one persona. */
export function gain(c: Context, change: Partial<Behaviour>, persona: PersonaId): number {
  const base = baselineBehaviour(c.profile);
  return reduction(dose(c, base, persona), dose(c, { ...base, ...change }, persona));
}

/** Hour of the cheapest daytime slot to open windows or exercise, by lowest outdoor PM2.5. */
export function bestHour(c: Context, width = 1): number {
  const daytime = c.day.pm25.slice(9, 18);
  return 9 + cleanestWindow(daytime, width);
}
