/** Tests for the local store's React hooks on the server and for storage that cannot even be reached. */
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/core/types";
import { hasSavedProfile, loadProfile, saveProfile, useHasSavedProfile, useProfile } from "./local";

/** Shows whether a household is saved and which area it is in. */
function Status() {
  const saved = useHasSavedProfile();
  const [profile] = useProfile();
  return <p>{`${saved ? "saved" : "new"} in ${profile.locality}`}</p>;
}

const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

afterEach(() => {
  if (original) Object.defineProperty(globalThis, "localStorage", original);
});

describe("local store hooks", () => {
  it("reads as saved with the default household on the server, so first-run UI never flashes", () => {
    saveProfile({ ...DEFAULT_PROFILE, locality: "saket" });
    expect(renderToString(<Status />)).toContain(`saved in ${DEFAULT_PROFILE.locality}`);
  });

  it("reads the real state on the client", () => {
    render(<Status />);
    expect(screen.getByText(`new in ${DEFAULT_PROFILE.locality}`)).toBeInTheDocument();
  });

  it("falls back to the defaults when localStorage itself throws on access", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
    expect(hasSavedProfile()).toBe(false);
    expect(() => saveProfile(DEFAULT_PROFILE)).not.toThrow();
  });

  it("keeps rendering when storage is reachable but refuses every read", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem() {
          throw new Error("SecurityError");
        },
        setItem() {
          throw new Error("SecurityError");
        },
      },
    });
    render(<Status />);
    expect(screen.getByText(`new in ${DEFAULT_PROFILE.locality}`)).toBeInTheDocument();
  });

  it("works without web storage at all, as in a plain server runtime", () => {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: undefined });
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
    expect(hasSavedProfile()).toBe(false);
    expect(() => saveProfile({ ...DEFAULT_PROFILE, locality: "saket" })).not.toThrow();
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });
});
