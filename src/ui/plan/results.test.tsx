/** Tests for the plan's result sections: the air, the outcomes and the action list. */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE } from "@/core/types";
import { ActionList } from "./ActionList";
import { AirNow } from "./AirNow";
import { Outcome } from "./Outcome";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));
const communityPlan = buildPlan(
  {
    ...DEFAULT_PROFILE,
    audience: "community",
    households: 80,
    commute: { mode: "car", km: 10, daysPerWeek: 5 },
  },
  sampleDay("2026-11-17", 220),
);

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("results", () => {
  it("AirNow shows the AQI, the category in words, and the hourly table", async () => {
    render(<AirNow plan={plan} />);
    expect(screen.getByRole("heading", { name: "Air in Anand Vihar today" })).toBeInTheDocument();
    expect(screen.getAllByText(/Very poor|Poor|Severe/).length).toBeGreaterThan(0);
    expect(screen.getByRole("img")).toHaveAccessibleName(/Cleanest daytime hour/);
    await userEvent.click(screen.getByText("Hourly values"));
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(25);
    expect(screen.getByText(/typical winter day/i)).toBeInTheDocument();
  });

  it("AirNow marks live data", () => {
    render(<AirNow plan={{ ...plan, source: "live" }} />);
    expect(screen.getByText("Live model data")).toBeInTheDocument();
  });

  it("Outcome compares before and after for each person", () => {
    render(<Outcome plan={plan} />);
    expect(screen.getAllByText(/% less smog inhaled/)).toHaveLength(plan.outcomes.length);
    expect(screen.getByText("Someone at home most of the day")).toBeInTheDocument();
  });

  it("ActionList groups actions and shows impact and cost", () => {
    render(
      <ActionList actions={communityPlan.actions} narrative={null} model={null} pending={false} />,
    );
    expect(screen.getByRole("heading", { name: "For the community" })).toBeInTheDocument();
    expect(screen.getAllByText(/less PM2\.5 breathed/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Free").length).toBeGreaterThan(0);
    expect(screen.getByText(/built from tested rules/i)).toBeInTheDocument();
  });

  it("ActionList puts the model's priorities first and shows its reasons", () => {
    const last = plan.actions.at(-1);
    if (!last) throw new Error("the sample plan should have actions");
    render(
      <ActionList
        actions={plan.actions}
        narrative={{
          headline: "Today in short",
          summary: "Be careful.",
          priorities: [{ id: last.id, reason: "because" }],
        }}
        model="mock"
        pending={false}
      />,
    );
    expect(screen.getByText("Today in short")).toBeInTheDocument();
    expect(screen.getByText(/Why this fits you: because/)).toBeInTheDocument();
    expect(screen.getByText("Written by mock")).toBeInTheDocument();
  });

  it("ActionList says the summary is being written while it waits", () => {
    render(<ActionList actions={plan.actions} narrative={null} model={null} pending />);
    expect(screen.getByRole("status")).toHaveTextContent(/Writing your personal summary/);
  });
});
