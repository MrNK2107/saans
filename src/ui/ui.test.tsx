/** Tests for the landing page and the site shell (header, footer, skip link). */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/core/plan";
import { sampleDay } from "@/core/sample";
import { DEFAULT_PROFILE } from "@/core/types";
import { loadProfile, saveProfile } from "@/store/local";
import * as api from "./api";
import { Home } from "./landing/Home";
import { Footer } from "./shell/Footer";
import { Header } from "./shell/Header";
import { SkipLink } from "./shell/SkipLink";

const plan = buildPlan(DEFAULT_PROFILE, sampleDay("2026-11-17", 220));

/** The element's parent, failing the test if it has none. */
function parentOf(element: HTMLElement): HTMLElement {
  const parent = element.parentElement;
  if (!parent) throw new Error("expected a parent element");
  return parent;
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Home", () => {
  it("explains the product and links to the plan", async () => {
    vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
    render(<Home />);
    expect(await screen.findByRole("heading", { name: /AQI [0-9]+/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Build my plan" })).toHaveAttribute("href", "/plan");
    const steps = parentOf(screen.getByRole("heading", { name: "How it works" }));
    expect(within(steps).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "Your day in eight bands" })).toBeInTheDocument();
  });

  it("follows the saved language", () => {
    vi.spyOn(api, "fetchPlan").mockResolvedValue({ plan });
    saveProfile({ ...DEFAULT_PROFILE, language: "hi" });
    render(<Home />);
    expect(screen.getByRole("link", { name: "मेरा प्लान बनाएँ" })).toBeInTheDocument();
  });
});

describe("shell", () => {
  it("switches language from the header and remembers it", async () => {
    render(<Header />);
    await userEvent.click(screen.getByRole("button", { name: /switch language to hindi/i }));
    expect(loadProfile().language).toBe("hi");
    expect(document.documentElement.lang).toBe("hi");
  });

  it("renders the disclaimer, data credit and skip link", () => {
    render(
      <>
        <SkipLink />
        <Footer />
      </>,
    );
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute(
      "href",
      "#main",
    );
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo/)).toBeInTheDocument();
  });
});
