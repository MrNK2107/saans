"use client";
/** The main column of the Today page once the plan has arrived. */
import { buildBands } from "@/core/bands";
import { describeAction } from "@/core/catalog";
import { saveProfile } from "@/store/local";
import type { PlanResponse } from "../api";
import { useNowHour } from "../useNowHour";
import { useT } from "../useT";
import { ActionList } from "./ActionList";
import { AirNow } from "./AirNow";
import { BandGrid } from "./BandGrid";
import { Outcome } from "./Outcome";
import { QuickSetup } from "./QuickSetup";
import { RightNow } from "./RightNow";
import { TodayHead } from "./TodayHead";
import type { PlanData } from "./usePlanData";

interface Props {
  view: PlanData;
  data: PlanResponse;
  onEdit: () => void;
}

/** Notices shown above the bands: the example-household note and any server notice. */
function Notices({ view, data }: Omit<Props, "onEdit">) {
  const { t } = useT();
  return (
    <>
      {view.isExample && view.hasSaved && <p className="notice">{t("plan.example")}</p>}
      {data.notice && <p className="notice">{data.notice}</p>}
    </>
  );
}

/** Headline, bands, right-now strip, first-run setup, outcomes, actions, the air, and an edit button. */
export function PlanBody({ view, data, onEdit }: Props) {
  const { t, lang } = useT();
  const nowHour = useNowHour();
  const bands = buildBands(data.plan);
  const first = data.plan.actions[0];

  return (
    <>
      <TodayHead plan={data.plan} />
      <Notices view={view} data={data} />
      <BandGrid bands={bands} nowHour={nowHour} />
      <RightNow
        bands={bands}
        nowHour={nowHour}
        firstAction={first ? describeAction(first, lang).title : null}
      />
      {!view.hasSaved && (
        <QuickSetup
          profile={view.profile}
          onDone={(next) => saveProfile(next)}
          onSkip={() => saveProfile(view.profile)}
        />
      )}
      <Outcome plan={data.plan} />
      <ActionList
        actions={data.plan.actions}
        narrative={view.narrative?.narrative ?? null}
        model={view.narrative?.ai ?? null}
        pending={view.narrativePending}
      />
      <AirNow plan={data.plan} />
      <p className="edit-row">
        <button type="button" className="btn btn-secondary" onClick={onEdit}>
          {t("today.edit")}
        </button>
      </p>
    </>
  );
}
