/** Tests for the landing page's live air preview: changing the area and the failed-load message. */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE } from "@/core/types";
import { loadProfile } from "@/store/local";
import * as api from "../api";
import { Home } from "./Home";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Home live air", () => {
  it("remembers a new area and loads its air", async () => {
    const fetchPlan = vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
    render(<Home />);
    expect(await screen.findByRole("heading", { level: 2, name: /AQI/ })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Where do you live?"), "saket");
    expect(loadProfile().locality).toBe("saket");
    await waitFor(() =>
      expect(fetchPlan).toHaveBeenLastCalledWith(
        expect.objectContaining({ locality: "saket" }),
        expect.any(AbortSignal),
      ),
    );
  });

  it("says plainly when today's air could not be loaded", async () => {
    vi.spyOn(api, "fetchPlan").mockRejectedValue(new Error("offline"));
    render(<Home />);
    expect(screen.getByRole("status")).toHaveTextContent("Reading today's air…");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "We couldn't build your plan. Please try again.",
      ),
    );
    expect(screen.queryByRole("heading", { name: /AQI/ })).toBeNull();
  });
});
