/** Builders for the actions that change the air inside the home. */
import { MIN_GAIN, dose, gain, type Action, type Context } from "./action-model";
import { baselineBehaviour, reduction, type Behaviour } from "./exposure";

/** Opening hours tried for a single daily airing. */
const AIRING_HOURS = [10, 11, 12, 13, 14, 15, 16];

/** Keep windows shut, or air the house once at the cleanest hour, whichever lowers the dose most. */
export function windowsAction(c: Context): Action | null {
  const base = baselineBehaviour(c.profile);
  const options: { windows: Behaviour["windows"]; label: string | number }[] = [
    { windows: "closed", label: "closed" },
    ...AIRING_HOURS.map((h) => ({ windows: { openHour: h }, label: h })),
  ];
  let best = options[0];
  let bestDose = Infinity;
  for (const o of options) {
    const d = dose(c, { ...base, windows: o.windows }, c.home);
    if (d < bestDose) {
      bestDose = d;
      best = o;
    }
  }
  const pct = reduction(dose(c, base, c.home), bestDose);
  if (!best || pct < MIN_GAIN) return null;
  return {
    id: "windows",
    group: "indoor",
    cost: "free",
    impactPct: pct,
    co2Kg: null,
    params: { when: best.label },
  };
}

/** Run a good HEPA purifier, unless the home already has one. */
export function purifierAction(c: Context): Action | null {
  if (c.profile.home.purifier === "good") return null;
  const pct = gain(c, { purifier: "good" }, c.home);
  if (pct < MIN_GAIN) return null;
  return {
    id: "purifier",
    group: "indoor",
    cost: "medium",
    impactPct: pct,
    co2Kg: null,
    params: { owned: c.profile.home.purifier },
  };
}

/** Use a range hood while cooking on a flame. */
export function hoodAction(c: Context): Action | null {
  const { home } = c.profile;
  if (home.rangeHood || home.cooking === "induction") return null;
  const pct = gain(c, { rangeHood: true }, c.home);
  if (pct < MIN_GAIN) return null;
  return { id: "hood", group: "indoor", cost: "low", impactPct: pct, co2Kg: null, params: {} };
}

/** Move to a cleaner cooking fuel: biomass to LPG, any other flame to induction. */
export function fuelAction(c: Context): Action | null {
  const { cooking } = c.profile.home;
  if (cooking === "induction" || cooking === "png") return null;
  const to = cooking === "biomass" ? "lpg" : "induction";
  const pct = gain(c, { cooking: to }, c.home);
  if (pct < MIN_GAIN) return null;
  return {
    id: "cooking_fuel",
    group: "indoor",
    cost: "medium",
    impactPct: pct,
    co2Kg: null,
    params: { to },
  };
}
