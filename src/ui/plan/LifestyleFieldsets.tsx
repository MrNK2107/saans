"use client";
/** The "how they live" parts of the household form: the daily commute and the home itself. */
import { COOKING, HOME_SIZES, MODES, PURIFIERS, SCHOOL_RUNS, type Mode } from "@/core/types";
import { useT } from "../useT";
import { CheckChoice, NumberField, SelectField } from "./FormFields";
import { clamp, type DraftProps } from "./useProfileDraft";

/** The usual way of travelling and, unless working from home, how far and how often. */
export function CommuteFieldset({ draft, patch, id }: DraftProps) {
  const { t } = useT();
  const commute = draft.commute;
  const setMode = (mode: Mode) =>
    patch({
      commute: { ...commute, mode, daysPerWeek: mode === "wfh" ? 0 : commute.daysPerWeek || 5 },
    });
  return (
    <fieldset>
      <legend>{t("form.commute")}</legend>
      <SelectField
        id={id("mode")}
        label={t("form.mode")}
        value={commute.mode}
        options={MODES}
        text={(m) => t(`mode.${m}`)}
        onChange={setMode}
      />
      {commute.mode !== "wfh" && (
        <div className="grid-2">
          <NumberField
            id={id("km")}
            label={t("form.km")}
            decimal
            min={0}
            max={100}
            value={commute.km}
            onChange={(raw) => patch({ commute: { ...commute, km: clamp(raw, 0, 100) } })}
          />
          <NumberField
            id={id("days")}
            label={t("form.days")}
            min={0}
            max={7}
            value={commute.daysPerWeek}
            onChange={(raw) => patch({ commute: { ...commute, daysPerWeek: clamp(raw, 0, 7) } })}
          />
        </div>
      )}
    </fieldset>
  );
}

/** Room size, cooking fuel, purifier, school run, range hood and outdoor exercise. */
export function HomeFieldset({ draft, patch, id }: DraftProps) {
  const { t } = useT();
  const { home, lifestyle } = draft;
  return (
    <fieldset>
      <legend>{t("form.home")}</legend>
      <div className="grid-2">
        <SelectField
          id={id("size")}
          label={t("form.size")}
          value={home.size}
          options={HOME_SIZES}
          text={(s) => t(`size.${s}`)}
          onChange={(size) => patch({ home: { ...home, size } })}
        />
        <SelectField
          id={id("cook")}
          label={t("form.cooking")}
          value={home.cooking}
          options={COOKING}
          text={(c) => t(`cook.${c}`)}
          onChange={(cooking) => patch({ home: { ...home, cooking } })}
        />
        <SelectField
          id={id("pur")}
          label={t("form.purifier")}
          value={home.purifier}
          options={PURIFIERS}
          text={(p) => t(`pur.${p}`)}
          onChange={(purifier) => patch({ home: { ...home, purifier } })}
        />
        <SelectField
          id={id("school")}
          label={t("form.school")}
          value={lifestyle.schoolRun}
          options={SCHOOL_RUNS}
          text={(s) => t(`school.${s}`)}
          onChange={(schoolRun) => patch({ lifestyle: { ...lifestyle, schoolRun } })}
        />
      </div>
      <CheckChoice
        label={t("form.hood")}
        checked={home.rangeHood}
        onChange={(rangeHood) => patch({ home: { ...home, rangeHood } })}
      />
      <CheckChoice
        label={t("form.exercise")}
        checked={lifestyle.outdoorExercise}
        onChange={(outdoorExercise) => patch({ lifestyle: { ...lifestyle, outdoorExercise } })}
      />
    </fieldset>
  );
}
