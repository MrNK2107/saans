/** Tests for the assistant inside the Today page: saving approved changes, refusing bad ones, one question at a time. */
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE } from "@/core/types";
import { loadProfile, saveProfile } from "@/store/local";
import * as api from "../api";
import { Assistant } from "./Assistant";
import { PlanApp } from "./PlanApp";
import { useAssistant } from "./useAssistant";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));

/** The form around the question box, failing the test if there is none. */
function questionForm(): HTMLFormElement {
  const form = screen.getByLabelText("Your question").closest("form");
  if (!form) throw new Error("expected the question box inside a form");
  return form;
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("assistant on the Today page", () => {
  it("saves an approved change to the household", async () => {
    saveProfile(DEFAULT_PROFILE);
    vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
    vi.spyOn(api, "fetchNarrative").mockResolvedValue({ ai: null, narrative: null });
    vi.spyOn(api, "sendChat").mockResolvedValue({
      reply: "Switch to the metro.",
      changes: [{ change: { op: "set_commute_mode", mode: "metro" }, text: "Take the metro" }],
    });
    render(<PlanApp />);
    await userEvent.type(await screen.findByLabelText("Your question"), "commute?");
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    await userEvent.click(await screen.findByRole("button", { name: "Apply and recompute" }));
    await waitFor(() => expect(loadProfile().commute.mode).toBe("metro"));
  });

  it("leaves out the first-action line when the plan has no actions", async () => {
    saveProfile(DEFAULT_PROFILE);
    vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan: { ...plan, actions: [] } });
    vi.spyOn(api, "fetchNarrative").mockResolvedValue({ ai: null, narrative: null });
    render(<PlanApp />);
    expect(await screen.findByRole("heading", { name: "Right now" })).toBeInTheDocument();
    expect(screen.queryByText(/^Start with:/)).toBeNull();
  });
});

describe("useAssistant", () => {
  it("does not apply a change that names an unknown area", async () => {
    vi.spyOn(api, "sendChat").mockResolvedValue({
      reply: "Move?",
      changes: [{ change: { op: "set_locality", id: "atlantis" }, text: "Move to Atlantis" }],
    });
    const onChange = vi.fn();
    render(<Assistant profile={DEFAULT_PROFILE} onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Your question"), "move");
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    await userEvent.click(await screen.findByRole("button", { name: "Apply and recompute" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText("Move to Atlantis")).toBeNull();
  });

  it("asks one question at a time and ignores a blank one", async () => {
    let answer: (reply: api.ChatResponse) => void = () => {};
    const send = vi
      .spyOn(api, "sendChat")
      .mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(<Assistant profile={DEFAULT_PROFILE} onChange={vi.fn()} />);
    fireEvent.submit(questionForm());
    expect(send).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Your question"), "first");
    fireEvent.submit(questionForm());
    await userEvent.type(screen.getByLabelText("Your question"), "second");
    fireEvent.submit(questionForm());
    expect(send).toHaveBeenCalledOnce();
    expect(screen.getByText("Thinking…")).toBeInTheDocument();
    await act(async () => answer({ reply: "One answer.", changes: [] }));
    expect(screen.getByText("One answer.")).toBeInTheDocument();
    expect(screen.getByLabelText("Your question")).toHaveFocus();
  });

  it("ignores an approval for a proposal that no longer exists", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useAssistant(DEFAULT_PROFILE, onChange));
    act(() => result.current.approve(0));
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.proposals).toEqual([]);
  });
});
