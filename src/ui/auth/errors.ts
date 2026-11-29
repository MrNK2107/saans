/** Maps Firebase Auth error codes to plain-language messages, and holds the sign-in form's rules. */
import type { Key } from "@/i18n";

/** Codes that mean "the person simply changed their mind": there is nothing to report. */
const SILENT = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);

/** Every code worth explaining, with the message it maps to. */
const MESSAGES = new Map<string, Key>(
  Object.entries({
    "auth/invalid-credential": "auth.err.invalid",
    "auth/invalid-login-credentials": "auth.err.invalid",
    "auth/wrong-password": "auth.err.invalid",
    "auth/user-not-found": "auth.err.invalid",
    "auth/email-already-in-use": "auth.err.exists",
    "auth/weak-password": "auth.err.weak",
    "auth/invalid-email": "auth.err.email",
    "auth/missing-email": "auth.err.email",
    "auth/popup-blocked": "auth.err.popup",
    "auth/unauthorized-domain": "auth.err.domain",
    "auth/network-request-failed": "auth.err.network",
    "auth/too-many-requests": "auth.err.many",
    "auth/operation-not-allowed": "auth.err.disabled",
    "auth/admin-restricted-operation": "auth.err.disabled",
  } satisfies Record<string, Key>),
);

/**
 * Turns a Firebase Auth error code into a message the person can act on. Codes that mean "the person
 * simply changed their mind" map to null: there is nothing to report.
 */
export function authErrorKey(code: string): Key | null {
  if (SILENT.has(code)) return null;
  return MESSAGES.get(code) ?? "auth.error";
}

/** A deliberately loose email check: something@domain.tld, no spaces. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** The shortest password accepted when creating an account. */
export const MIN_PASSWORD = 8;
