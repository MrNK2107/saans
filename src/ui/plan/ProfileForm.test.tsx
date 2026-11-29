/** Tests for the household form: submitting, clamping, and fields that appear only when they apply. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE, type Profile } from "@/core/types";
import { ProfileForm } from "./ProfileForm";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("ProfileForm", () => {
  const setup = (profile: Profile = DEFAULT_PROFILE) => {
    const onSubmit = vi.fn<(next: Profile) => void>();
    render(<ProfileForm profile={profile} onSubmit={onSubmit} />);
    return onSubmit;
  };

  it("submits the edited household", async () => {
    const onSubmit = setup();
    await userEvent.selectOptions(screen.getByLabelText("Area"), "dwarka");
    await userEvent.selectOptions(screen.getByLabelText("Air purifier"), "good");
    await userEvent.click(screen.getByLabelText("Asthma"));
    await userEvent.click(screen.getByLabelText(/hood or exhaust/));
    await userEvent.click(screen.getByLabelText("Someone exercises outdoors"));
    await userEvent.click(screen.getByRole("button", { name: "Update my plan" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      locality: "dwarka",
      home: { purifier: "good", rangeHood: true },
      conditions: ["asthma"],
      lifestyle: { outdoorExercise: false },
    });
  });

  it("clamps numbers and blocks an empty household", async () => {
    const onSubmit = setup();
    const adults = screen.getByLabelText("Adults", { exact: true });
    await userEvent.clear(adults);
    await userEvent.type(adults, "99");
    expect(adults).toHaveValue(12);
    for (const label of ["Children under 5", "Children 5 to 17", "Adults", "Adults 60 and over"]) {
      const input = screen.getByLabelText(label, { exact: true });
      await userEvent.clear(input);
    }
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update my plan" })).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows community and commute fields only when they apply", async () => {
    setup();
    expect(screen.queryByLabelText("Households in the community")).toBeNull();
    await userEvent.click(screen.getByLabelText("A housing society or community"));
    expect(screen.getByLabelText("Households in the community")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Usual way of travelling"), "wfh");
    expect(screen.queryByLabelText("Distance each way (km)")).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Usual way of travelling"), "metro");
    expect(screen.getByLabelText("Days a week")).toHaveValue(5);
    await userEvent.type(screen.getByLabelText("Distance each way (km)"), "5");
    await userEvent.selectOptions(screen.getByLabelText("School run"), "school_bus");
    await userEvent.selectOptions(screen.getByLabelText("Cooking fuel"), "induction");
    await userEvent.selectOptions(screen.getByLabelText("Size of the rooms you share"), "large");
  });
});
