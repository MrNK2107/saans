/** Tests for the shared UI hooks and the site origin: the Delhi clock, keyed requests and SITE_URL. */
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNowHour } from "./useNowHour";
import { useRequest } from "./useRequest";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Shows the hook's hour, or a placeholder before hydration. */
function Clock() {
  const hour = useNowHour();
  return <p>{hour === null ? "hour unknown" : `hour ${hour}`}</p>;
}

describe("useNowHour", () => {
  it("reads as unknown during server rendering", () => {
    expect(renderToString(<Clock />)).toContain("hour unknown");
  });

  it("follows Delhi time and ticks forward every minute", () => {
    vi.useFakeTimers({ now: new Date("2026-11-17T05:29:30Z") });
    const { unmount } = render(<Clock />);
    expect(screen.getByText("hour 10")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByText("hour 11")).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

/** Runs a keyed request and shows its answer, with buttons to change the key and retry. */
function Probe({ load }: { load: (key: string) => Promise<string> }) {
  const [key, setKey] = useState("a");
  const { current, retry } = useRequest(key, () => load(key), "Fallback message");
  const shown = current === null ? "waiting" : "data" in current ? current.data : current.error;
  return (
    <>
      <p role="status">{shown}</p>
      <button type="button" onClick={() => setKey("b")}>
        Switch
      </button>
      <button type="button" onClick={retry}>
        Retry
      </button>
    </>
  );
}

describe("useRequest", () => {
  it("shows the fallback message when the request fails with something that is not an Error", async () => {
    render(<Probe load={() => Promise.reject("plain string")} />);
    expect(await screen.findByText("Fallback message")).toBeInTheDocument();
  });

  it("shows an Error's own message, and retries on request", async () => {
    const load = vi
      .fn<(key: string) => Promise<string>>()
      .mockRejectedValueOnce(new Error("Server said no"))
      .mockResolvedValue("fresh answer");
    render(<Probe load={load} />);
    expect(await screen.findByText("Server said no")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("fresh answer")).toBeInTheDocument();
  });

  it("ignores the failure of a request that was superseded by a new key", async () => {
    let failOld: (reason: Error) => void = () => {};
    const load = vi.fn((key: string) =>
      key === "a"
        ? new Promise<string>((_, reject) => (failOld = reject))
        : Promise.resolve("answer for b"),
    );
    render(<Probe load={load} />);
    await userEvent.click(screen.getByRole("button", { name: "Switch" }));
    expect(await screen.findByText("answer for b")).toBeInTheDocument();
    await act(async () => failOld(new Error("stale failure")));
    expect(screen.queryByText("stale failure")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("answer for b");
  });

  it("keeps only the answer that matches the current key", async () => {
    const { result } = renderHook(() => useRequest("k", async () => 7, "x"));
    await waitFor(() => expect(result.current.current).toEqual({ key: "k#0", data: 7 }));
  });
});

describe("SITE_URL", () => {
  it("uses the configured origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://saans.example");
    const { SITE_URL } = await import("./site");
    expect(SITE_URL).toBe("https://saans.example");
  });

  it("falls back to localhost when no origin is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
    const { SITE_URL } = await import("./site");
    expect(SITE_URL).toBe("http://localhost:3000");
  });
});
