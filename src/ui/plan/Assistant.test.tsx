/** Tests for the household chat: proposals, approval, dismissal and the unavailable state. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE } from "@/core/types";
import * as api from "../api";
import { Assistant } from "./Assistant";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Assistant", () => {
  it("shows a proposed change and applies it only on approval", async () => {
    vi.spyOn(api, "sendChat").mockResolvedValue({
      reply: "A purifier would help.",
      changes: [
        { change: { op: "set_purifier", level: "good" }, text: "Use a good HEPA purifier at home" },
      ],
    });
    const onChange = vi.fn();
    render(<Assistant profile={DEFAULT_PROFILE} onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Your question"), "purifier?");
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText("A purifier would help.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Apply and recompute" }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ home: expect.objectContaining({ purifier: "good" }) }),
    );
    expect(screen.queryByText("Suggested change:")).toBeNull();
  });

  it("lets the person dismiss a proposal", async () => {
    vi.spyOn(api, "sendChat").mockResolvedValue({
      reply: "Try this.",
      changes: [{ change: { op: "set_range_hood", value: true }, text: "Run the hood" }],
    });
    const onChange = vi.fn();
    render(<Assistant profile={DEFAULT_PROFILE} onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Your question"), "cooking");
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    await userEvent.click(await screen.findByRole("button", { name: "Not now" }));
    expect(screen.queryByText("Run the hood")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("explains plainly when the assistant is unavailable", async () => {
    vi.spyOn(api, "sendChat").mockRejectedValue(new Error("down"));
    render(<Assistant profile={DEFAULT_PROFILE} onChange={vi.fn()} />);
    await userEvent.type(screen.getByLabelText("Your question"), "hello");
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/isn't available/);
  });

  it("ignores an empty question", async () => {
    const send = vi.spyOn(api, "sendChat");
    render(<Assistant profile={DEFAULT_PROFILE} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
    expect(send).not.toHaveBeenCalled();
  });
});
