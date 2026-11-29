/** Tests for the Today page: loading, retry, editing the household, the bands and the first-run setup. */
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE } from "@/core/types";
import { loadProfile } from "@/store/local";
import * as api from "../api";
import { PlanApp } from "./PlanApp";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));

/** The element's parent, failing the test if it has none. */
function parentOf(element: HTMLElement): HTMLElement {
  const parent = element.parentElement;
  if (!parent) throw new Error("expected a parent element");
  return parent;
}

/** Serves the sample plan and an empty narrative. */
function mockApi() {
  vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
  vi.spyOn(api, "fetchNarrative").mockResolvedValue({ ai: null, narrative: null });
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("PlanApp", () => {
  it("shows the plan at once and the AI summary when it arrives", async () => {
    vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
    let resolve: (v: api.NarrateResponse) => void = () => {};
    vi.spyOn(api, "fetchNarrative").mockReturnValue(new Promise((r) => (resolve = r)));
    render(<PlanApp />);
    expect(screen.getByText("Reading today's air…")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Air in/ })).toBeInTheDocument();
    expect(screen.getByText(/Writing your personal summary/)).toBeInTheDocument();
    await act(async () =>
      resolve({
        ai: "mock",
        narrative: { headline: "Hello today", summary: "Short.", priorities: [] },
      }),
    );
    expect(await screen.findByText("Hello today")).toBeInTheDocument();
  });

  it("offers a retry when the plan cannot be built", async () => {
    const fetchPlan = vi
      .spyOn(api, "fetchPlan")
      .mockRejectedValueOnce(new Error("Server said no"))
      .mockResolvedValue({ plan });
    vi.spyOn(api, "fetchNarrative").mockResolvedValue({ ai: null, narrative: null });
    render(<PlanApp />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Server said no");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /Air in/ })).toBeInTheDocument(),
    );
    expect(fetchPlan).toHaveBeenCalledTimes(2);
  });

  it("recomputes and remembers the household when the form is submitted", async () => {
    const fetchPlan = vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan, notice: "Typical day" });
    vi.spyOn(api, "fetchNarrative").mockResolvedValue({ ai: null, narrative: null });
    render(<PlanApp />);
    expect(await screen.findByText("Typical day")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit your household" }));
    await userEvent.selectOptions(screen.getByLabelText("Area"), "saket");
    await userEvent.click(screen.getByRole("button", { name: "Update my plan" }));
    await waitFor(() => expect(loadProfile().locality).toBe("saket"));
    await waitFor(() => expect(fetchPlan.mock.calls.length).toBeGreaterThan(1));
  });

  it("shows the day as eight bands, a right-now strip and the proof", async () => {
    mockApi();
    render(<PlanApp />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(/AQI [0-9]+/);
    const bands = parentOf(screen.getByRole("heading", { name: "Your day in eight bands" }));
    expect(within(bands).getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByRole("heading", { name: "Right now" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What your choices change" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeInTheDocument();
  });

  it("walks a first-time visitor through three quick questions", async () => {
    mockApi();
    render(<PlanApp />);
    await screen.findByRole("heading", { name: "Set up in three steps" });
    await userEvent.selectOptions(screen.getByLabelText("Where do you live?"), "saket");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByLabelText("Adults only"));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByLabelText("Metro or bus"));
    await userEvent.click(screen.getByRole("button", { name: "Make my plan" }));
    const saved = loadProfile();
    expect(saved.locality).toBe("saket");
    expect(saved.members).toEqual({ infants: 0, children: 0, adults: 2, seniors: 0 });
    expect(saved.commute.mode).toBe("metro");
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Set up in three steps" })).toBeNull(),
    );
  });

  it("lets a visitor skip the setup and keep the example", async () => {
    mockApi();
    render(<PlanApp />);
    await userEvent.click(await screen.findByRole("button", { name: "Skip and use the example" }));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Set up in three steps" })).toBeNull(),
    );
    expect(await screen.findByText(/example household/)).toBeInTheDocument();
  });
});
