"use client";
/** The chat panel: the conversation log, proposed changes awaiting approval, and the question box. */
import { useId } from "react";
import type { Profile } from "@/core/types";
import type { Turn } from "@/ai/contracts";
import type { ChatResponse } from "../api";
import { useT } from "../useT";
import { useAssistant } from "./useAssistant";

interface Props {
  profile: Profile;
  onChange: (next: Profile) => void;
}

/** The running conversation, announced politely to screen readers. */
function ChatLog({
  history,
  busy,
  error,
}: {
  history: Turn[];
  busy: boolean;
  error: string | null;
}) {
  const { t } = useT();
  return (
    <div className="log" role="log" aria-live="polite" aria-relevant="additions">
      {history.map((turn, i) => (
        <p key={i} className={turn.role === "user" ? "turn me" : "turn bot"}>
          {turn.text}
        </p>
      ))}
      {busy && <p className="turn bot">{t("chat.thinking")}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface ProposalsProps {
  proposals: ChatResponse["changes"];
  onApprove: (index: number) => void;
  onDismiss: (index: number) => void;
}

/** Each change the assistant suggests, with buttons to apply or dismiss it. */
function Proposals({ proposals, onApprove, onDismiss }: ProposalsProps) {
  const { t } = useT();
  return proposals.map((p, i) => (
    <div key={`${p.text}-${i}`} className="proposal">
      <p>
        <strong>{t("chat.propose")}:</strong> {p.text}
      </p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => onApprove(i)}>
          {t("chat.approve")}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => onDismiss(i)}>
          {t("chat.dismiss")}
        </button>
      </div>
    </div>
  ));
}

/** A conversation about the household's air. The assistant proposes changes; the person approves them. */
export function Assistant({ profile, onChange }: Props) {
  const { t } = useT();
  const uid = useId();
  const { history, proposals, text, setText, busy, error, field, ask, approve, dismiss } =
    useAssistant(profile, onChange);

  return (
    <section id="ask" className="assistant" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`}>{t("chat.title")}</h2>
      <p className="hint">{t("chat.hint")}</p>
      <ChatLog history={history} busy={busy} error={error} />
      <Proposals proposals={proposals} onApprove={approve} onDismiss={dismiss} />
      <form onSubmit={ask} className="ask">
        <label htmlFor={`${uid}-q`}>{t("chat.label")}</label>
        <div className="row">
          <input
            id={`${uid}-q`}
            ref={field}
            type="text"
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()}>
            {t("chat.send")}
          </button>
        </div>
      </form>
    </section>
  );
}
