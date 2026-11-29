"use client";
/** Loads the household's plan and AI summary and derives what the Today page shows from them. */
import { DEFAULT_PROFILE, type Profile } from "@/core/types";
import { useHasSavedProfile, useProfile } from "@/store/local";
import { fetchNarrative, fetchPlan, type NarrateResponse, type PlanResponse } from "../api";
import { useRequest, type Result } from "../useRequest";
import { useT } from "../useT";

/** The payload of a finished request, or null while it is loading or after it failed. */
export function dataOf<T>(result: Result<T> | null): T | null {
  return result && "data" in result ? result.data : null;
}

/** The profile as a key with the language pinned, since the plan's numbers do not depend on it. */
const languageFree = (profile: Profile) => JSON.stringify({ ...profile, language: "en" });

/** The saved household, its plan request and its narrative, ready for the Today page. */
export function usePlanData() {
  const { t } = useT();
  const [profile] = useProfile();
  const hasSaved = useHasSavedProfile();

  // The numbers don't depend on the display language; the AI's wording does.
  const plan = useRequest<PlanResponse>(
    languageFree(profile),
    (signal) => fetchPlan(profile, signal),
    t("state.error"),
  );
  const words = useRequest<NarrateResponse>(
    JSON.stringify(profile),
    (signal) => fetchNarrative(profile, signal),
    t("state.error"),
  );

  return {
    profile,
    hasSaved,
    // Until the household is edited, the plan is for the built-in example family, and says so.
    isExample: languageFree(profile) === languageFree(DEFAULT_PROFILE),
    planResult: plan.current,
    retry: plan.retry,
    data: dataOf(plan.current),
    narrative: dataOf(words.current),
    narrativePending: !words.current,
  };
}

/** Everything `usePlanData` returns. */
export type PlanData = ReturnType<typeof usePlanData>;
