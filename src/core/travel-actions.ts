/** Builders for the commute switch and the community-wide actions. */
import { MIN_GAIN, dose, type Action, type Context } from "./action-model";
import { co2Saved, monthlyCo2Kg } from "./emissions";
import { baselineBehaviour, reduction } from "./exposure";
import type { Mode } from "./types";

/** Lower-carbon modes to try, each with the longest trip (km) it suits. */
const GREEN_MODES: readonly { mode: Mode; maxKm: number }[] = [
  { mode: "metro", maxKm: Infinity },
  { mode: "bus", maxKm: Infinity },
  { mode: "e_rickshaw", maxKm: Infinity },
  { mode: "walk", maxKm: 3 },
  { mode: "cycle", maxKm: 8 },
];
/** A greener trip must not raise the inhaled dose by more than this (percent). */
const MAX_DOSE_RISE = 5;
/** Riders per shared car, and the share of households assumed to join a carpool. */
const CAR_SHARE = 3;
const CARPOOL_UPTAKE = 0.3;

interface Switch {
  mode: Mode;
  kg: number;
  pct: number;
}

/** More CO2 saved wins; on a tie, the larger dose reduction wins. */
const beats = (s: Switch, best: Switch | null): boolean =>
  !best || s.kg > best.kg || (s.kg === best.kg && s.pct > best.pct);

/** The greenest eligible switch that does not mean breathing noticeably more smog. */
function bestSwitch(c: Context): Switch | null {
  const { commute } = c.profile;
  const base = baselineBehaviour(c.profile);
  const before = dose(c, base, "commuter");
  let best: Switch | null = null;
  for (const { mode, maxKm } of GREEN_MODES) {
    if (mode === commute.mode || commute.km > maxKm) continue;
    const s: Switch = {
      mode,
      kg: co2Saved(commute, commute.mode, mode),
      pct: reduction(before, dose(c, { ...base, mode }, "commuter")),
    };
    // That rules out cycling in a severe spell.
    if (s.kg <= 0 || s.pct < -MAX_DOSE_RISE) continue;
    if (beats(s, best)) best = s;
  }
  return best;
}

/** The lowest-carbon way to make this trip that does not raise how much smog the traveller breathes. */
export function commuteAction(c: Context): Action | null {
  const { commute } = c.profile;
  if (!c.personas.includes("commuter") || commute.mode === "wfh" || commute.daysPerWeek === 0)
    return null;
  const best = bestSwitch(c);
  if (!best) return null;
  return {
    id: "commute_switch",
    group: "commute",
    cost: "low",
    impactPct: best.pct,
    co2Kg: best.kg,
    params: {
      from: commute.mode,
      to: best.mode,
      now: Math.round(monthlyCo2Kg(commute, commute.mode)),
    },
  };
}

/** A shared clean-air room, when one large purified room would help the society. */
function cleanAirRoom(c: Context): Action | null {
  const { profile } = c;
  const room = baselineBehaviour({
    ...profile,
    home: { ...profile.home, size: "large", purifier: "good" },
  });
  const before = dose(c, baselineBehaviour(profile), c.home);
  const pct = reduction(before, dose(c, room, c.home));
  if (profile.home.purifier === "good" || pct < MIN_GAIN) return null;
  return {
    id: "clean_air_room",
    group: "community",
    cost: "medium",
    impactPct: pct,
    co2Kg: null,
    params: { n: profile.households },
  };
}

/** A carpool roster, when the usual commute is by private vehicle. */
function carpool(c: Context): Action | null {
  const { commute, households: n } = c.profile;
  const mode = commute.mode;
  if (mode !== "car" && mode !== "two_wheeler") return null;
  const monthly = monthlyCo2Kg(commute, mode);
  // A shared car cuts each rider's share to a third; only some households join.
  const kg = Math.round(monthly * (1 - 1 / CAR_SHARE) * n * CARPOOL_UPTAKE);
  if (kg <= 0) return null;
  return {
    id: "carpool",
    group: "community",
    cost: "free",
    impactPct: null,
    co2Kg: kg,
    params: { n, joined: Math.round(n * CARPOOL_UPTAKE) },
  };
}

/** Society-wide actions, only for a community audience. */
export function communityActions(c: Context): Action[] {
  if (c.profile.audience !== "community") return [];
  const noBurning: Action = {
    id: "no_burning",
    group: "community",
    cost: "free",
    impactPct: null,
    co2Kg: null,
    params: { n: c.profile.households },
  };
  return [cleanAirRoom(c), carpool(c), noBurning].filter((a): a is Action => a !== null);
}
