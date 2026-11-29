"use client";

/** The sign-in dialog: a native modal offering Google first, then email and password. */
import { useEffect, useId, useRef } from "react";
import type { T } from "@/i18n";
import { signInWithGoogle } from "@/store/auth";
import { useT } from "../useT";
import { EmailForm } from "./EmailForm";
import { GoogleLogo } from "./GoogleLogo";
import { useAuthForm, type AuthForm } from "./useAuthForm";

/** Opens the dialog as a modal once it is in the document. */
function useShowModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    // Guarded because React's dev double-mount runs this twice; showModal() on an open dialog throws.
    if (el && !el.open) el.showModal();
    // No close() on cleanup: it would fire onClose and unmount the dialog straight after it opened
    // in dev. Unmounting removes the element, which dismisses a modal dialog on its own.
  }, []);
  return dialog;
}

/** "Forgot password?" while signing in, and the switch between signing in and signing up. */
function AuthLinks({ form, t }: { form: AuthForm; t: T }) {
  const signingIn = form.mode === "in";
  return (
    <div className="auth-links">
      {signingIn && (
        <button type="button" className="link-button" disabled={form.busy} onClick={form.reset}>
          {t("auth.forgot")}
        </button>
      )}
      <button type="button" className="link-button" onClick={form.switchMode}>
        {signingIn ? t("auth.switch.toUp") : t("auth.switch.toIn")}
      </button>
    </div>
  );
}

/**
 * Sign in or create an account, with Google or an email and password. Mounted only while open, so
 * every visit starts clean. The native <dialog> traps focus, closes on Escape and restores focus.
 */
export function AuthDialog({ onClose }: { onClose: () => void }) {
  const { t, lang } = useT();
  const uid = useId();
  const dialog = useShowModal();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const close = () => dialog.current?.close();
  const form = useAuthForm({ close, emailRef, passwordRef });

  return (
    <dialog
      ref={dialog}
      className="auth-dialog"
      aria-labelledby={`${uid}-title`}
      lang={lang}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === dialog.current) close();
      }}
    >
      <div className="auth-body">
        <div className="auth-head">
          <h2 id={`${uid}-title`}>{t("auth.title")}</h2>
          <button
            type="button"
            className="btn btn-quiet btn-icon"
            aria-label={t("auth.close")}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <p className="hint">{t("auth.lede")}</p>

        <button
          type="button"
          className="btn btn-google"
          disabled={form.busy}
          onClick={() => void form.attempt(signInWithGoogle)}
        >
          <GoogleLogo />
          {t("auth.google")}
        </button>

        <div className="divider">
          <span>{t("auth.or")}</span>
        </div>

        <EmailForm uid={uid} form={form} t={t} emailRef={emailRef} passwordRef={passwordRef} />
        <AuthLinks form={form} t={t} />
      </div>
    </dialog>
  );
}
