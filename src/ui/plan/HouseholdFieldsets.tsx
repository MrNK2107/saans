"use client";
/** The "who and where" parts of the household form: area, audience, members and health conditions. */
import { AUDIENCES, CONDITIONS } from "@/core/types";
import { useT } from "../useT";
import { CheckChoice, NumberField, RadioFieldset } from "./FormFields";
import { LocalitySelect } from "./LocalitySelect";
import { clamp, toggled, type DraftProps } from "./useProfileDraft";

const MEMBER_FIELDS = [
  ["infants", "form.infants", 6],
  ["children", "form.children", 10],
  ["adults", "form.adults", 12],
  ["seniors", "form.seniors", 6],
] as const;

/** The area, whether the plan is for a family or a community, and the community's size. */
export function PlaceFields({ draft, patch, id }: DraftProps) {
  const { t } = useT();
  return (
    <>
      <LocalitySelect
        id={id("area")}
        label={t("form.area")}
        value={draft.locality}
        onChange={(locality) => patch({ locality })}
      />
      <RadioFieldset
        legend={t("form.audience")}
        name={id("audience")}
        options={AUDIENCES}
        value={draft.audience}
        text={(a) => t(`form.audience.${a}`)}
        onSelect={(audience) => patch({ audience })}
      />
      {draft.audience === "community" && (
        <NumberField
          id={id("hh")}
          label={t("form.households")}
          min={1}
          max={5000}
          value={draft.households}
          onChange={(raw) => patch({ households: clamp(raw, 1, 5000) })}
        />
      )}
    </>
  );
}

/** How many people of each age live at home, with an alert when nobody is counted. */
export function MembersFieldset({ draft, patch, id, noOne }: DraftProps & { noOne: boolean }) {
  const { t } = useT();
  return (
    <fieldset>
      <legend>{t("form.members")}</legend>
      <div className="grid-2">
        {MEMBER_FIELDS.map(([key, label, max]) => (
          <NumberField
            key={key}
            id={id(key)}
            label={t(label)}
            min={0}
            max={max}
            value={draft.members[key]}
            onChange={(raw) => patch({ members: { ...draft.members, [key]: clamp(raw, 0, max) } })}
          />
        ))}
      </div>
      {noOne && (
        <p className="error" role="alert">
          {t("form.members")}
        </p>
      )}
    </fieldset>
  );
}

/** Health conditions that make someone more sensitive to smog. */
export function ConditionsFieldset({ draft, patch }: Omit<DraftProps, "id">) {
  const { t } = useT();
  return (
    <fieldset>
      <legend>{t("form.conditions")}</legend>
      <p className="hint">{t("form.conditions.hint")}</p>
      {CONDITIONS.map((c) => (
        <CheckChoice
          key={c}
          label={t(`cond.${c}`)}
          checked={draft.conditions.includes(c)}
          onChange={() => patch({ conditions: toggled(draft.conditions, c) })}
        />
      ))}
    </fieldset>
  );
}
