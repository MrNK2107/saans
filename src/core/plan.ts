/** Builds the day's plan: hourly air, ranked actions, and the combined effect for each persona. */
import {
  careActions,
  commuteAction,
  communityActions,
  exerciseAction,
  fuelAction,
  hoodAction,
  maskAction,
  purifierAction,
  windowsAction,
  type Action,
  type Context,
} from "./actions";
import { aqiOf, categoryOf, categoryOfPm25 } from "./aqi";
import { baselineBehaviour, exposure, reduction, type Exposure, type PersonaId } from "./exposure";
import { grapStage, type GrapStage } from "./grap";
import { findLocality } from "./localities";
import { contextOf, mean, recommended, worstThree } from "./plan-inputs";
import type { Category, Day, Profile } from "./types";

/** Air quality for one hour of the day. */
export interface HourlyPoint {
  hour: number;
  pm25: number;
  aqi: number;
  category: Category;
}

/** How one persona's day changes when the plan is followed. */
export interface Outcome {
  persona: PersonaId;
  before: Exposure;
  after: Exposure;
  /** Percentage fewer PM2.5 particles inhaled over the day when every recommended action is followed. */
  reductionPct: number;
  beforeCategory: Category;
  afterCategory: Category;
}

/** Everything the app shows for one household on one day. */
export interface Plan {
  date: string;
  source: Day["source"];
  locality: string;
  hourly: HourlyPoint[];
  meanPm25: number;
  meanAqi: number;
  peakAqi: number;
  category: Category;
  grap: GrapStage;
  sensitive: boolean;
  /** Start of the cleanest daytime hour, and the three dirtiest hours of the day. */
  cleanestHour: number;
  worstHours: number[];
  outcomes: Outcome[];
  actions: Action[];
}

/** Builders whose benefit the exposure model can measure, ranked together by impact. */
const MEASURED = [
  windowsAction,
  purifierAction,
  maskAction,
  exerciseAction,
  hoodAction,
  fuelAction,
];

/** The measured actions that clear the bar, largest impact first (every measured builder sets `impactPct`). */
function measuredActions(c: Context): Action[] {
  return MEASURED.map((make) => make(c))
    .filter((a): a is Action => a !== null)
    .sort((a, b) => Number(b.impactPct) - Number(a.impactPct));
}

/** Before-and-after exposure for each persona when every measured action is followed. */
function outcomesOf(c: Context, measured: Action[]): Outcome[] {
  const { profile, day } = c;
  const base = baselineBehaviour(profile);
  const plan = recommended(profile, measured);
  return c.personas.map((persona): Outcome => {
    const before = exposure(day, profile, base, persona);
    const after = exposure(day, profile, plan, persona);
    return {
      persona,
      before,
      after,
      reductionPct: reduction(before.dose, after.dose),
      beforeCategory: categoryOfPm25(before.meanConc),
      afterCategory: categoryOfPm25(after.meanConc),
    };
  });
}

/** Hourly PM2.5 with its AQI and category. */
function hourlyOf(day: Day): HourlyPoint[] {
  return day.pm25.map((pm25, hour) => {
    const aqi = aqiOf(pm25, day.pm10[hour] ?? 0);
    return { hour, pm25, aqi, category: categoryOf(aqi) };
  });
}

/** Start of the cleanest daytime hour (09:00 to 17:00). */
function cleanestDaytimeHour(pm25: readonly number[]): number {
  const daytime = pm25.slice(9, 18);
  return 9 + daytime.indexOf(Math.min(...daytime));
}

/** The full plan for one household on one day. */
export function buildPlan(profile: Profile, day: Day): Plan {
  const c = contextOf(profile, day);
  const hourly = hourlyOf(day);
  const worst = worstThree(day.pm25);
  const measured = measuredActions(c);
  const commute = commuteAction(c);
  const actions = [
    ...careActions(c, worst.join(", ")),
    ...measured,
    ...(commute ? [commute] : []),
    ...communityActions(c),
  ];
  return {
    date: day.date,
    source: day.source,
    locality: findLocality(profile.locality)?.name ?? profile.locality,
    hourly,
    meanPm25: Math.round(mean(day.pm25)),
    meanAqi: c.meanAqi,
    peakAqi: Math.max(...hourly.map((h) => h.aqi)),
    category: categoryOf(c.meanAqi),
    grap: grapStage(c.meanAqi),
    sensitive: c.sensitive,
    cleanestHour: cleanestDaytimeHour(day.pm25),
    worstHours: worst,
    outcomes: outcomesOf(c, measured),
    actions,
  };
}
