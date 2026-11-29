/** Tests for the Today page's edge cases: empty errors, unknown hours, Hindi dates and blocked submits. */
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBands } from "@/core/bands";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE, type Profile } from "@/core/types";
import { saveProfile } from "@/store/local";
import { ActionList } from "./ActionList";
import { SelectField } from "./FormFields";
import { PlanStatus } from "./PlanStatus";
import { ProfileForm } from "./ProfileForm";
import { QuickSetup } from "./QuickSetup";
import { RightNow } from "./RightNow";
import { TodayHead } from "./TodayHead";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("plan edge cases", () => {
  it("credits a generic AI when the summary does not name its model", () => {
    render(
      <ActionList
        actions={plan.actions}
        narrative={{ headline: "Calm morning", summary: "Short.", priorities: [] }}
        model={null}
        pending={false}
      />,
    );
    expect(screen.getByRole("heading", { name: "Calm morning" })).toBeInTheDocument();
    expect(screen.getByText("Written by AI")).toBeInTheDocument();
  });

  it("ignores a select value that is not one of its options", () => {
    const onChange = vi.fn();
    render(
      <SelectField
        id="fuel"
        label="Fuel"
        value="lpg"
        options={["lpg", "png"] as const}
        text={(o) => o.toUpperCase()}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Fuel"), { target: { value: "coal" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Fuel"), { target: { value: "png" } });
    expect(onChange).toHaveBeenCalledWith("png");
  });

  it("shows the generic error when the server sends an empty message", async () => {
    const onRetry = vi.fn();
    render(<PlanStatus result={{ key: "k", error: "" }} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't build your plan. Please try again.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("leaves out the current-band advice until the hour is known", () => {
    render(<RightNow bands={buildBands(plan)} nowHour={null} firstAction={null} />);
    const strip = screen.getByRole("region", { name: "Right now" });
    expect(within(strip).getByText(/^Cleanest window:/)).toBeInTheDocument();
    expect(within(strip).queryByText(/^Start with:/)).toBeNull();
    expect(within(strip).getAllByRole("paragraph")).toHaveLength(1);
  });

  it("writes the date in Hindi for a Hindi household", () => {
    saveProfile({ ...DEFAULT_PROFILE, language: "hi" });
    render(<TodayHead plan={plan} level={2} />);
    expect(screen.getByText(/^आज, /)).toHaveTextContent("नवंबर");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(`AQI ${plan.meanAqi}`);
  });
});

describe("household forms", () => {
  const empty: Profile = {
    ...DEFAULT_PROFILE,
    members: { infants: 0, children: 0, adults: 0, seniors: 0 },
  };

  it("never submits an empty household, even if the form is forced to submit", () => {
    const onSubmit = vi.fn();
    render(<ProfileForm profile={empty} onSubmit={onSubmit} />);
    const form = screen.getByRole("form", { name: "Your household" });
    fireEvent.submit(form);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Update my plan" })).toBeDisabled();
  });

  it("clamps the community size and commuting days, and unticks a condition", async () => {
    const onSubmit = vi.fn<(next: Profile) => void>();
    render(
      <ProfileForm profile={{ ...DEFAULT_PROFILE, conditions: ["asthma"] }} onSubmit={onSubmit} />,
    );
    await userEvent.click(screen.getByLabelText("A housing society or community"));
    const households = screen.getByLabelText("Households in the community");
    await userEvent.clear(households);
    await userEvent.type(households, "9999");
    expect(households).toHaveValue(5000);
    await userEvent.selectOptions(screen.getByLabelText("Usual way of travelling"), "metro");
    const days = screen.getByLabelText("Days a week");
    await userEvent.clear(days);
    await userEvent.type(days, "9");
    expect(days).toHaveValue(7);
    expect(screen.getByLabelText("Asthma")).toBeChecked();
    await userEvent.click(screen.getByLabelText("Asthma"));
    expect(screen.getByLabelText("Asthma")).not.toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Update my plan" }));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      audience: "community",
      households: 5000,
      conditions: [],
      commute: { mode: "metro", daysPerWeek: 7 },
    });
  });

  it("lets the first-run setup step back to an earlier question", async () => {
    render(<QuickSetup profile={DEFAULT_PROFILE} onDone={vi.fn()} onSkip={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Where do you live?")).toBeInTheDocument();
  });
});
