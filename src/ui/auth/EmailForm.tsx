"use client";

/** The email-and-password half of the sign-in dialog: two fields, the current note and submit. */
import type { T } from "@/i18n";
import type { RefObject } from "react";
import type { AuthForm, Note } from "./useAuthForm";

/** The note under the fields: an alert for errors, a polite status for information. */
function NoteMessage({ id, note, t }: { id: string; note: Note; t: T }) {
  const error = note.kind === "error";
  return (
    <p id={id} role={error ? "alert" : "status"} className={error ? "error" : "notice"}>
      {t(note.key, note.params)}
    </p>
  );
}

function submitLabel({ busy, mode }: AuthForm, t: T): string {
  if (busy) return t("auth.busy");
  return mode === "in" ? t("auth.mode.in") : t("auth.mode.up");
}

interface EmailFormProps {
  uid: string;
  form: AuthForm;
  t: T;
  emailRef: RefObject<HTMLInputElement | null>;
  passwordRef: RefObject<HTMLInputElement | null>;
}

/** Email and password fields wired to the sign-in form state, with field ids derived from `uid`. */
export function EmailForm({ uid, form, t, emailRef, passwordRef }: EmailFormProps) {
  const noteId = `${uid}-note`;
  return (
    <form onSubmit={form.submit} noValidate>
      <div className="field">
        <label htmlFor={`${uid}-email`}>{t("auth.email")}</label>
        <input
          id={`${uid}-email`}
          ref={emailRef}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => form.setEmail(e.target.value)}
          aria-invalid={form.invalidEmail}
          aria-describedby={form.invalidEmail ? noteId : undefined}
        />
      </div>
      <div className="field">
        <label htmlFor={`${uid}-password`}>{t("auth.password")}</label>
        <input
          id={`${uid}-password`}
          ref={passwordRef}
          type="password"
          autoComplete={form.mode === "in" ? "current-password" : "new-password"}
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          aria-invalid={form.invalidPassword}
          aria-describedby={form.invalidPassword ? noteId : undefined}
        />
        {form.mode === "up" && <span className="hint">{t("auth.password.hint")}</span>}
      </div>

      {form.note && <NoteMessage id={noteId} note={form.note} t={t} />}

      <button type="submit" className="btn btn-primary btn-block" disabled={form.busy}>
        {submitLabel(form, t)}
      </button>
    </form>
  );
}
