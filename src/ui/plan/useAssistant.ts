"use client";
/** State and actions for the household chat: the conversation, pending proposals, and approving them. */
import { useRef, useState, type FormEvent } from "react";
import { applyChange } from "@/core/changes";
import type { Profile } from "@/core/types";
import type { Turn } from "@/ai/contracts";
import { sendChat, type ChatResponse } from "../api";
import { useT } from "../useT";

/** How many recent turns are sent with each question. */
const HISTORY_SENT = 10;

/** The chat's history, proposals, draft text and status, plus ask, approve and dismiss. */
export function useAssistant(profile: Profile, onChange: (next: Profile) => void) {
  const { t } = useT();
  const [history, setHistory] = useState<Turn[]>([]);
  const [proposals, setProposals] = useState<ChatResponse["changes"]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);

  async function ask(e: FormEvent) {
    e.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    const next: Turn[] = [...history, { role: "user", text: question }];
    setHistory(next);
    setText("");
    setBusy(true);
    setError(null);
    setProposals([]);
    try {
      const res = await sendChat(profile, next.slice(-HISTORY_SENT));
      setHistory([...next, { role: "assistant", text: res.reply }]);
      setProposals(res.changes);
    } catch {
      setError(t("chat.unavailable"));
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  }

  const dismiss = (index: number) => setProposals((all) => all.filter((_, i) => i !== index));

  function approve(index: number) {
    const proposal = proposals[index];
    const applied = proposal ? applyChange(profile, proposal.change) : null;
    if (applied) onChange(applied);
    dismiss(index);
  }

  return { history, proposals, text, setText, busy, error, field, ask, approve, dismiss };
}
