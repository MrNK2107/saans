/**
 * Indicative planning constants for the exposure model. None is a measurement; they are listed
 * together so the README can state the assumptions plainly.
 */
import type { Mode } from "./types";

/** Where a person is during part of an hour. */
export type Place = "home" | "away" | "commute" | "outdoor";
/** Mask worn outdoors and on the commute. */
export type MaskLevel = "none" | "cloth" | "n95";

/** Air volume of the rooms people actually share (m³). */
export const HOME_VOLUME = { small: 35, medium: 55, large: 80 } as const;
/** Air changes per hour from outside: a leaky Indian flat with windows shut, and with them open. */
export const ACH = { closed: 0.8, open: 4 } as const;
/** Share of outdoor PM2.5 that survives the walls and window gaps. */
export const PENETRATION = 0.8;
/** Particle settling, per hour. */
export const DEPOSITION = 0.25;
/** Clean-air delivery rate for particles (m³/h) by purifier class. */
export const CADR = { none: 0, budget: 120, good: 300 } as const;
/** PM2.5 released while cooking (µg per hour of cooking, whole kitchen). */
export const COOKING_EMISSION = {
  lpg: 10_000,
  png: 8_000,
  induction: 1_000,
  biomass: 80_000,
} as const;
/** Share of cooking particles that reach the shared rooms. */
export const COOKING_SHARE = 0.6;
/** Share of cooking particles a range hood removes. */
export const HOOD_CAPTURE = 0.5;
/** Hours of the day when the household cooks. */
export const COOKING_HOURS: readonly number[] = [7, 8, 19, 20];
/** The usual airing habit: windows open in the morning and late afternoon. */
export const HABIT_OPEN: readonly number[] = [7, 8, 9, 16, 17];

/** Fraction of outdoor PM2.5 reaching a person while indoors away from home (office, school). */
export const AWAY_FACTOR = 0.6;
/** In-vehicle and in-station factors against the roadside level. */
export const COMMUTE_FACTOR: Record<Mode, number> = {
  car: 0.6,
  two_wheeler: 1,
  auto: 1,
  bus: 0.8,
  metro: 0.5,
  e_rickshaw: 1,
  walk: 1,
  cycle: 1,
  wfh: 0,
};
/** Typical door-to-door speed in city traffic (km/h). */
export const SPEED: Record<Mode, number> = {
  car: 18,
  two_wheeler: 22,
  auto: 17,
  bus: 14,
  metro: 30,
  e_rickshaw: 15,
  walk: 4.5,
  cycle: 12,
  wfh: 1,
};
/** Breathing rate (m³/h) by activity. Walking and cycling make people breathe two to three times more. */
export const BREATHING: Record<Place, number> = {
  home: 0.6,
  away: 0.7,
  commute: 0.8,
  outdoor: 2.5,
};
/** Breathing rate (m³/h) on an active commute, overriding the seated commute rate. */
export const COMMUTE_BREATHING: Partial<Record<Mode, number>> = { walk: 1.6, cycle: 2.5 };
/** Share of particles that still reach the lungs through each mask. */
export const MASK_PENETRATION: Record<MaskLevel, number> = { none: 1, cloth: 0.7, n95: 0.25 };
