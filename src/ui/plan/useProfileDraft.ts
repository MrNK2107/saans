"use client";
/** Holds the household form's unsaved draft and the small pure helpers its fields share. */
import { useState } from "react";
import type { Profile } from "@/core/types";

/** Parses a number input, rounds it, and keeps it within [min, max]; anything unreadable becomes 0 before clamping. */
export const clamp = (value: string, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number(value)) || 0));

/** The list with `item` added if it was missing, or removed if it was there. */
export function toggled<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** Everyone counted in the household. */
export function memberTotal(members: Profile["members"]): number {
  return members.infants + members.children + members.adults + members.seniors;
}

/** What every fieldset of the household form receives: the draft, a way to change it, and the id builder. */
export interface DraftProps {
  draft: Profile;
  patch: (next: Partial<Profile>) => void;
  id: (name: string) => string;
}

/** A local copy of the profile that fields can patch; `noOne` is true when the household is empty. */
export function useProfileDraft(profile: Profile) {
  const [draft, setDraft] = useState<Profile>(profile);
  const patch = (next: Partial<Profile>) => setDraft((d) => ({ ...d, ...next }));
  return { draft, patch, noOne: memberTotal(draft.members) === 0 };
}
