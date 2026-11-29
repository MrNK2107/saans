/** Tests for the error and 404 pages, the web manifest, robots.txt and the sitemap. */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/ui/site";
import ErrorPage from "./error";
import manifest from "./manifest";
import NotFound from "./not-found";
import robots from "./robots";
import sitemap from "./sitemap";

describe("ErrorPage", () => {
  it("reassures the person and retries on request", () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("boom")} reset={reset} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.queryByText(/boom/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe("NotFound", () => {
  it("links back home", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Saans" })).toHaveAttribute("href", "/");
  });
});

describe("metadata routes", () => {
  it("makes the app installable, opening on the plan", () => {
    expect(manifest()).toMatchObject({
      name: "Saans",
      start_url: "/plan",
      display: "standalone",
    });
  });

  it("keeps crawlers out of the API and points them at the sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/api/" },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });

  it("lists the two public pages", () => {
    expect(sitemap()).toEqual([{ url: `${SITE_URL}/` }, { url: `${SITE_URL}/plan` }]);
  });
});
