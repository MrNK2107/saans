/** Builders for the actions that change a person's daily routine outdoors. */
import {
  MIN_GAIN,
  OPEN_MODES,
  bestHour,
  dose,
  gain,
  type Action,
  type Context,
} from "./action-model";
import { baselineBehaviour, reduction } from "./exposure";

/** AQI above which outdoor precautions are advised. */
const CAUTION_AQI = 100;

/** Wear a fitted N95 on the commute on a polluted day. */
export function maskAction(c: Context): Action | null {
  const { mode } = c.profile.commute;
  if (!c.personas.includes("commuter") || mode === "wfh" || c.meanAqi <= CAUTION_AQI) return null;
  const pct = gain(c, { mask: "n95" }, "commuter");
  if (pct < MIN_GAIN) return null;
  return {
    id: "mask",
    group: "routine",
    cost: "low",
    impactPct: pct,
    co2Kg: null,
    params: { open: OPEN_MODES.includes(mode) ? 1 : 0 },
  };
}

/** Move an outdoor workout to the cleanest hour, or indoors, whichever lowers the dose most. */
export function exerciseAction(c: Context): Action | null {
  if (!c.profile.lifestyle.outdoorExercise) return null;
  const hour = bestHour(c);
  const options: { exerciseHour: number | null; label: string | number }[] = [
    { exerciseHour: hour, label: hour },
    { exerciseHour: null, label: "indoors" },
  ];
  const base = baselineBehaviour(c.profile);
  const before = dose(c, base, c.mover);
  const scored = options.map((o) => ({
    o,
    d: dose(c, { ...base, exerciseHour: o.exerciseHour }, c.mover),
  }));
  scored.sort((a, b) => a.d - b.d);
  const top = scored[0];
  if (!top) return null;
  const pct = reduction(before, top.d);
  if (pct < MIN_GAIN) return null;
  return {
    id: "exercise",
    group: "routine",
    cost: "free",
    impactPct: pct,
    co2Kg: null,
    params: { when: top.o.label },
  };
}

/** True when the household has children or infants who travel to school on a polluted day. */
function needsSchoolRun(c: Context): boolean {
  const { children, infants } = c.profile.members;
  const hasKids = children > 0 || infants > 0;
  return hasKids && c.profile.lifestyle.schoolRun !== "none" && c.meanAqi > CAUTION_AQI;
}

/** Precautions for vulnerable members and the school run; `peak` names the dirtiest hours. */
export function careActions(c: Context, peak: string): Action[] {
  const out: Action[] = [];
  if (c.sensitive && c.meanAqi > CAUTION_AQI) {
    out.push({
      id: "protect_sensitive",
      group: "routine",
      cost: "free",
      impactPct: null,
      co2Kg: null,
      params: { peak },
    });
  }
  if (needsSchoolRun(c)) {
    out.push({
      id: "school_run",
      group: "routine",
      cost: "free",
      impactPct: null,
      co2Kg: null,
      params: { run: c.profile.lifestyle.schoolRun },
    });
  }
  return out;
}
