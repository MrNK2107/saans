"use client";
/** The hour-by-hour PM2.5 chart and its accessible table alternative. */
import { CATEGORY_LABEL } from "@/core/catalog";
import type { Plan } from "@/core/plan";
import { useT } from "../useT";

const W = 480;
const H = 150;
const PAD = 22;
const BAR = (W - PAD) / 24;
const AXIS_HOURS = [0, 6, 12, 18];

/** One bar per hour, marked when it is among the worst hours or is the cleanest. */
function HourlyBars({ plan, summary }: { plan: Plan; summary: string }) {
  const max = Math.max(...plan.hourly.map((h) => h.pm25), 1);
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={summary} className="chart-svg">
      {plan.hourly.map((h) => {
        const height = Math.max(2, (h.pm25 / max) * H);
        const worst = plan.worstHours.includes(h.hour) ? " bar-worst" : "";
        const best = h.hour === plan.cleanestHour ? " bar-best" : "";
        return (
          <rect
            key={h.hour}
            x={PAD + h.hour * BAR}
            y={H - height}
            width={BAR - 3}
            height={height}
            className={`bar cat-${h.category}${worst}${best}`}
          />
        );
      })}
      {AXIS_HOURS.map((hour) => (
        <text key={hour} x={PAD + hour * BAR} y={H + 14} className="axis" aria-hidden="true">
          {hour}:00
        </text>
      ))}
    </svg>
  );
}

/** The same readings as a scrollable table inside a disclosure. */
function HourlyTable({ plan }: { plan: Plan }) {
  const { t, lang } = useT();
  return (
    <details className="table-toggle">
      <summary>{t("air.chart.table")}</summary>
      <div className="table-wrap" tabIndex={0} role="region" aria-label={t("air.chart.table")}>
        <table lang={lang}>
          <thead>
            <tr>
              <th scope="col">{t("air.hour")}</th>
              <th scope="col">
                {t("air.pm25")} ({t("air.unit")})
              </th>
              <th scope="col">{t("air.aqi")}</th>
            </tr>
          </thead>
          <tbody>
            {plan.hourly.map((h) => (
              <tr key={h.hour}>
                <th scope="row">{h.hour}:00</th>
                <td>{Math.round(h.pm25)}</td>
                <td>
                  {h.aqi} · {CATEGORY_LABEL[h.category][lang]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Hourly PM2.5 as bars, with a table alternative. Category is conveyed by text and pattern, not colour alone. */
export function HourlyChart({ plan }: { plan: Plan }) {
  const { t } = useT();
  const worst = plan.worstHours.join(", ");
  const summary = `${t("air.chart.title")}: ${t("air.cleanest", { hour: plan.cleanestHour })}. ${t("air.worst", { hours: worst })}.`;
  return (
    <figure className="chart">
      <figcaption>{t("air.chart.title")}</figcaption>
      <HourlyBars plan={plan} summary={summary} />
      <HourlyTable plan={plan} />
    </figure>
  );
}
