"use client";
/** The full household form: edits a draft of the profile and submits it once someone is at home. */
import { useId, type FormEvent } from "react";
import type { Profile } from "@/core/types";
import { useT } from "../useT";
import { MembersFieldset, ConditionsFieldset, PlaceFields } from "./HouseholdFieldsets";
import { CommuteFieldset, HomeFieldset } from "./LifestyleFieldsets";
import { useProfileDraft } from "./useProfileDraft";

interface Props {
  profile: Profile;
  onSubmit: (next: Profile) => void;
}

/** Every editable detail of the household; submitting is blocked while the household is empty. */
export function ProfileForm({ profile, onSubmit }: Props) {
  const { t } = useT();
  const { draft, patch, noOne } = useProfileDraft(profile);
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const fields = { draft, patch, id };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!noOne) onSubmit(draft);
  };

  return (
    <form className="card form" aria-labelledby={id("title")} onSubmit={submit}>
      <h2 id={id("title")}>{t("form.title")}</h2>
      <PlaceFields {...fields} />
      <MembersFieldset {...fields} noOne={noOne} />
      <ConditionsFieldset draft={draft} patch={patch} />
      <CommuteFieldset {...fields} />
      <HomeFieldset {...fields} />
      <button type="submit" className="btn btn-primary" disabled={noOne}>
        {t("form.submit")}
      </button>
    </form>
  );
}
