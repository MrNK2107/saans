/** The types the exposure model works with: personas, daily behaviour and the modelled result. */
import type { CADR, COOKING_EMISSION, MaskLevel } from "./exposure-constants";
import type { Mode } from "./types";

/** Who the dose is computed for: someone who commutes, or someone who stays home. */
export type PersonaId = "commuter" | "homebody";

/** Window habit: the usual airing, shut all day, or open for one chosen hour. */
export type Windows = "habit" | "closed" | { openHour: number };

/** The daily choices the model evaluates; actions change one field at a time. */
export interface Behaviour {
  mode: Mode;
  mask: MaskLevel;
  windows: Windows;
  purifier: keyof typeof CADR;
  /** Run the purifier only while someone is home (true) or all day (false). */
  purifierWhenHome: boolean;
  cooking: keyof typeof COOKING_EMISSION;
  rangeHood: boolean;
  /** Hour of the daily outdoor workout, or null for none. */
  exerciseHour: number | null;
}

/** The result of modelling one persona's day. */
export interface Exposure {
  /** Total PM2.5 inhaled over the day (µg). */
  dose: number;
  /** Mean concentration breathed, weighted by how much air is inhaled (µg/m³). */
  meanConc: number;
  /** Hour of the day with the highest inhaled dose. */
  peakHour: number;
  /** Indoor concentration at home, hourly (µg/m³). */
  indoor: number[];
}
