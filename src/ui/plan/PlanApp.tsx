"use client";
/** The Today page: lays out the plan, the assistant, the household drawer and the tab bar. */
import { useState } from "react";
import type { Profile } from "@/core/types";
import { saveProfile } from "@/store/local";
import { useT } from "../useT";
import { Assistant } from "./Assistant";
import { Drawer } from "./Drawer";
import { PlanBody } from "./PlanBody";
import { PlanStatus } from "./PlanStatus";
import { ProfileForm } from "./ProfileForm";
import { TabBar } from "./TabBar";
import { usePlanData } from "./usePlanData";

/** Today's plan for the saved household, with the editor in a drawer and the assistant alongside. */
export function PlanApp() {
  const { t, lang } = useT();
  const view = usePlanData();
  const [drawer, setDrawer] = useState(false);
  const openDrawer = () => setDrawer(true);
  const update = (next: Profile) => {
    saveProfile(next);
    setDrawer(false);
  };

  return (
    <div className="today" lang={lang}>
      <div className="today-main" id="today">
        <PlanStatus result={view.planResult} onRetry={view.retry} />
        {view.data && <PlanBody view={view} data={view.data} onEdit={openDrawer} />}
      </div>

      {view.data && (
        <div className="today-side">
          <Assistant profile={view.profile} onChange={(next) => saveProfile(next)} />
        </div>
      )}

      <Drawer open={drawer} onClose={() => setDrawer(false)} title={t("form.title")}>
        <ProfileForm key={JSON.stringify(view.profile)} profile={view.profile} onSubmit={update} />
      </Drawer>
      <TabBar onHome={openDrawer} />
    </div>
  );
}
