"use client";

/** State and actions behind the sign-in dialog: validation, Firebase calls and the message shown. */
import { useState, type FormEvent, type RefObject } from "react";
import type { Key } from "@/i18n";
import { codeOf, sendReset, signInWithEmail, signUpWithEmail } from "@/store/auth";
import { EMAIL_PATTERN, MIN_PASSWORD, authErrorKey } from "./errors";

/** Signing in to an existing account, or signing up for a new one. */
export type Mode = "in" | "up";
/** The one message under the form: an error to fix, or information such as "reset email sent". */
export type Note = { kind: "error" | "info"; key: Key; params?: Record<string, string> };
type Problem = { key: Key; field: "email" | "password" };

/** The first reason the form can't be sent yet, with the field the person should fix. */
function formProblem(mode: Mode, address: string, password: string): Problem | null {
  if (!EMAIL_PATTERN.test(address)) return { key: "auth.err.email", field: "email" };
  if (mode === "up" && password.length < MIN_PASSWORD) {
    return { key: "auth.err.weak", field: "password" };
  }
  if (mode === "in" && password.length === 0)
    return { key: "auth.err.required", field: "password" };
  return null;
}

/** Explains a failed Firebase call, or returns null when there is nothing to report. */
function noteFor(error: unknown): Note | null {
  const key = authErrorKey(codeOf(error));
  // Name the address Firebase refused, so the fix (adding it to the allowed list) is obvious.
  const params = key === "auth.err.domain" ? { host: window.location.hostname } : undefined;
  return key ? { kind: "error", key, params } : null;
}

/** Which fields the current note is about, so they can be marked invalid. */
function invalidFields(note: Note | null) {
  const error = note?.kind === "error" ? note.key : null;
  return {
    invalidEmail: error === "auth.err.email",
    invalidPassword: error === "auth.err.weak" || error === "auth.err.required",
  };
}

/** Everything the sign-in dialog renders from and calls into. */
export type AuthForm = ReturnType<typeof useAuthForm>;

/** How the form reaches the dialog: closing it, and focusing the field that needs fixing. */
export interface FormWiring {
  close: () => void;
  emailRef: RefObject<HTMLInputElement | null>;
  passwordRef: RefObject<HTMLInputElement | null>;
}

/**
 * Drives the sign-in form. `close` dismisses the dialog and is called after any successful sign-in;
 * every failure becomes a visible note instead.
 */
export function useAuthForm({ close, emailRef, passwordRef }: FormWiring) {
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  const flag = ({ key, field }: Problem) => {
    setNote({ kind: "error", key });
    (field === "email" ? emailRef : passwordRef).current?.focus();
  };

  /** Runs one Firebase step with the form busy, then `done` on success or a note on failure. */
  async function run(step: () => Promise<void>, done: () => void) {
    setBusy(true);
    setNote(null);
    try {
      await step();
      done();
    } catch (error) {
      setNote(noteFor(error));
    } finally {
      setBusy(false);
    }
  }

  /** Runs one sign-in step, closing the dialog on success and explaining any failure. */
  const attempt = (step: () => Promise<void>) => run(step, close);

  function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    const problem = formProblem(mode, address, password);
    if (problem) return flag(problem);
    void attempt(() =>
      mode === "in" ? signInWithEmail(address, password) : signUpWithEmail(address, password),
    );
  }

  async function reset() {
    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) return flag({ key: "auth.err.email", field: "email" });
    await run(
      () => sendReset(address),
      () => setNote({ kind: "info", key: "auth.reset.sent", params: { email: address } }),
    );
  }

  const switchMode = () => {
    setMode((m) => (m === "in" ? "up" : "in"));
    setNote(null);
  };

  return {
    mode,
    email,
    password,
    busy,
    note,
    setEmail,
    setPassword,
    attempt,
    submit,
    reset,
    switchMode,
    ...invalidFields(note),
  };
}
