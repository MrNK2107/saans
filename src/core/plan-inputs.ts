/** Derives the inputs a plan is built from: who is modelled, which hours stand out, and the combined behaviour. */
import type { Action, ActionId, Context } from "./action-model";
import { aqiOf } from "./aqi";
import { COOKING_EMISSION } from "./exposure-constants";
import { baselineBehaviour, type Behaviour, type PersonaId } from "./exposure";
import type { Day, Profile } from "./types";

/** Arithmetic mean; zero-length input divides by one instead of zero. */
export const mean = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

/** Picks the personas to model and the facts every action builder shares. */
export function contextOf(profile: Profile, day: Day): Context {
  const { members, conditions, commute } = profile;
  const vulnerable =
    members.infants + members.seniors + members.children > 0 || conditions.length > 0;
  const commutes = commute.mode !== "wfh" && commute.daysPerWeek > 0 && members.adults > 0;
  const personas: PersonaId[] = [];
  if (commutes) personas.push("commuter");
  if (vulnerable || !commutes) personas.push("homebody");
  const home: PersonaId = personas.includes("homebody") ? "homebody" : "commuter";
  const mover: PersonaId = commutes ? "commuter" : "homebody";
  return {
    profile,
    day,
    personas,
    home,
    mover,
    meanAqi: aqiOf(mean(day.pm25), mean(day.pm10)),
    sensitive: vulnerable,
  };
}

/** True when a param names a cooking fuel the model knows. */
const isFuel = (v: string | number | undefined): v is Behaviour["cooking"] =>
  typeof v === "string" && Object.hasOwn(COOKING_EMISSION, v);

/** How each measured action changes the day's behaviour. */
const ADOPT: Partial<Record<ActionId, (b: Behaviour, a: Action) => void>> = {
  purifier: (b) => {
    b.purifier = "good";
  },
  windows: (b, a) => {
    b.windows = a.params.when === "closed" ? "closed" : { openHour: Number(a.params.when) };
  },
  mask: (b) => {
    b.mask = "n95";
  },
  exercise: (b, a) => {
    b.exerciseHour = typeof a.params.when === "number" ? a.params.when : null;
  },
  hood: (b) => {
    b.rangeHood = true;
  },
  cooking_fuel: (b, a) => {
    if (isFuel(a.params.to)) b.cooking = a.params.to;
  },
};

/** Every recommended behaviour applied together, so the plan can state its combined effect. */
export function recommended(profile: Profile, actions: Action[]): Behaviour {
  const b = baselineBehaviour(profile);
  for (const a of actions) ADOPT[a.id]?.(b, a);
  return b;
}

/** The three dirtiest hours of the day, in clock order. */
export function worstThree(pm25: readonly number[]): number[] {
  return pm25
    .map((v, h) => ({ v, h }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 3)
    .map((x) => x.h)
    .sort((a, b) => a - b);
}
