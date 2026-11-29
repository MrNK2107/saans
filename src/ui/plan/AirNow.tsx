"use client";
/** The "air today" section: headline AQI facts, the GRAP stage, the data source and the hourly chart. */
import { CATEGORY_LABEL, GRAP_LABEL } from "@/core/catalog";
import type { Plan } from "@/core/plan";
import { useT } from "../useT";
import { HourlyChart } from "./HourlyChart";

/** The air itself: where the numbers come from, the official GRAP stage, and the hour-by-hour chart. */
export function AirNow({ plan }: { plan: Plan }) {
  const { t, lang } = useT();
  return (
    <section id="air" className="air" aria-labelledby="air-title">
      <h2 id="air-title">{t("air.title", { area: plan.locality })}</h2>
      <dl className="facts">
        <div>
          <dt>{t("air.aqi")}</dt>
          <dd>
            {plan.meanAqi} · {CATEGORY_LABEL[plan.category][lang]}
          </dd>
        </div>
        <div>
          <dt>{t("air.pm25")}</dt>
          <dd>
            {plan.meanPm25} {t("air.unit")}
          </dd>
        </div>
        <div>
          <dt>GRAP</dt>
          <dd>{GRAP_LABEL[plan.grap]?.[lang]}</dd>
        </div>
      </dl>
      <p className="hint">{t("air.grap")}</p>
      <p className={plan.source === "live" ? "source live" : "source sample"}>
        {plan.source === "live" ? t("air.live") : t("air.sample")}
      </p>
      <HourlyChart plan={plan} />
    </section>
  );
}
