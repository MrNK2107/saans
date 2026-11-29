/** Shape of the written advice attached to each action. */
import type { Action } from "./action-model";
import type { Localized } from "./types";

/** A short title and a longer explanation, each in every language. */
export interface AdviceEntry {
  title: Localized;
  body: Localized;
}

/** Writes the advice for one action, filling in its params. */
export type AdviceWriter = (a: Action) => AdviceEntry;
