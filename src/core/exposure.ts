/**
 * A transparent, deterministic model of how much PM2.5 a person breathes in a day.
 *
 * Indoors it is a one-zone mass balance (the standard first-order model used in indoor air
 * research): outdoor air leaks in, particles settle, a purifier removes them, cooking adds them.
 * The constants live in `exposure-constants.ts`.
 */
import {
  ACH,
  AWAY_FACTOR,
  BREATHING,
  CADR,
  COMMUTE_BREATHING,
  COMMUTE_FACTOR,
  COOKING_EMISSION,
  COOKING_HOURS,
  COOKING_SHARE,
  DEPOSITION,
  HABIT_OPEN,
  HOME_VOLUME,
  HOOD_CAPTURE,
  MASK_PENETRATION,
  PENETRATION,
  SPEED,
  type Place,
} from "./exposure-constants";
import type { Behaviour, Exposure, PersonaId, Windows } from "./exposure-types";
import type { Day, Profile } from "./types";

/** The model constants, re-exported so callers can keep importing them from here. */
export {
  ACH,
  AWAY_FACTOR,
  CADR,
  COMMUTE_FACTOR,
  COOKING_EMISSION,
  COOKING_HOURS,
  COOKING_SHARE,
  DEPOSITION,
  HABIT_OPEN,
  HOME_VOLUME,
  HOOD_CAPTURE,
  MASK_PENETRATION,
  PENETRATION,
  SPEED,
  type MaskLevel,
  type Place,
} from "./exposure-constants";
/** The model types, re-exported so callers can keep importing them from here. */
export type { Behaviour, Exposure, PersonaId, Windows } from "./exposure-types";

const hours = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Today's habits as recorded in the profile, before any recommended change. */
export function baselineBehaviour(p: Profile): Behaviour {
  return {
    mode: p.commute.mode,
    mask: "none",
    windows: "habit",
    purifier: p.home.purifier,
    purifierWhenHome: true,
    cooking: p.home.cooking,
    rangeHood: p.home.rangeHood,
    exerciseHour: p.lifestyle.outdoorExercise ? 6 : null,
  };
}

function isOpen(w: Windows, hour: number): boolean {
  if (w === "closed") return false;
  if (w === "habit") return HABIT_OPEN.includes(hour);
  return hour === w.openHour;
}

/** Hourly indoor PM2.5 for the shared rooms, solved exactly per hour and spun up over two days. */
export function indoorSeries(
  day: Day,
  p: Profile,
  b: Behaviour,
  personaAtHome: boolean[],
): number[] {
  const volume = HOME_VOLUME[p.home.size];
  const cooking =
    COOKING_EMISSION[b.cooking] * COOKING_SHARE * (b.rangeHood ? 1 - HOOD_CAPTURE : 1);
  let c = (day.pm25[0] ?? 0) * 0.5;
  const out: number[] = [];
  for (let step = 0; step < 48; step++) {
    const h = step % 24;
    const outdoor = day.pm25[h] ?? 0;
    const ach = isOpen(b.windows, h) ? ACH.open : ACH.closed;
    const cadr = !b.purifierWhenHome || personaAtHome[h] ? CADR[b.purifier] : 0;
    const source = COOKING_HOURS.includes(h) ? cooking : 0;
    const lambda = ach + DEPOSITION + cadr / volume;
    const steady = (PENETRATION * ach * outdoor + source / volume) / lambda;
    c = steady + (c - steady) * Math.exp(-lambda);
    if (step >= 24) out.push(c);
  }
  return out;
}

/** Fractions of each hour spent in each place for one weekday. */
function timeline(p: Profile, persona: PersonaId, b: Behaviour): Record<Place, number>[] {
  const slots = hours(24).map(() => ({ home: 1, away: 0, commute: 0, outdoor: 0 }));
  const move = (from: number, to: number, place: Place) => {
    for (let h = Math.floor(from); h < Math.ceil(to) && h < 24; h++) {
      if (h < 0) continue;
      const overlap = Math.min(to, h + 1) - Math.max(from, h);
      if (overlap <= 0) continue;
      const slot = slots[h];
      if (!slot) continue;
      const take = Math.min(overlap, slot.home);
      slot.home -= take;
      slot[place] += take;
    }
  };
  if (persona === "commuter" && b.mode !== "wfh") {
    const trip = Math.min(1.5, p.commute.km / SPEED[b.mode]);
    move(8 - trip, 8, "commute");
    move(8, 17, "away");
    move(17, 17 + trip, "commute");
  }
  if (b.exerciseHour !== null) move(b.exerciseHour, b.exerciseHour + 1, "outdoor");
  return slots;
}

/** Models one persona's day: where they are each hour, what they breathe there, and how much. */
export function exposure(day: Day, p: Profile, b: Behaviour, persona: PersonaId): Exposure {
  const slots = timeline(p, persona, b);
  const atHome = slots.map((s) => s.home > 0.5);
  const indoor = indoorSeries(day, p, b, atHome);
  const commuteRate = COMMUTE_BREATHING[b.mode] ?? BREATHING.commute;
  const masked = MASK_PENETRATION[b.mask];
  let dose = 0;
  let air = 0;
  let peakHour = 0;
  let peak = -1;
  slots.forEach((s, h) => {
    const outdoor = day.pm25[h] ?? 0;
    const parts: [number, number, number][] = [
      [s.home, BREATHING.home, indoor[h] ?? 0],
      [s.away, BREATHING.away, outdoor * AWAY_FACTOR],
      [s.commute, commuteRate, outdoor * COMMUTE_FACTOR[b.mode] * masked],
      [s.outdoor, BREATHING.outdoor, outdoor * masked],
    ];
    let hourDose = 0;
    for (const [fraction, rate, conc] of parts) {
      hourDose += fraction * rate * conc;
      air += fraction * rate;
    }
    dose += hourDose;
    if (hourDose > peak) {
      peak = hourDose;
      peakHour = h;
    }
  });
  return { dose, meanConc: air > 0 ? dose / air : 0, peakHour, indoor };
}

/** Whole-number percentage by which `after` is lower than `before` (negative when it is higher). */
export function reduction(before: number, after: number): number {
  return before > 0 ? Math.round(((before - after) / before) * 100) : 0;
}
