/** Architecture conventions: module headers, layer boundaries and file size, checked on every run. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path.replace(/\\/g, "/")];
  });
}

const files = walk("src").filter((f) => /\.(ts|tsx)$/.test(f));
const production = files.filter((f) => !/\.test\.tsx?$/.test(f));
const read = (f: string) => readFileSync(f, "utf8");
const importsOf = (f: string) =>
  [...read(f).matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1] ?? "");

/** Which import prefixes each layer may never use: lower layers know nothing of higher ones. */
const FORBIDDEN: Record<string, readonly string[]> = {
  "src/core/": [
    "react",
    "next",
    "firebase",
    "@google/genai",
    "@/ai",
    "@/server",
    "@/store",
    "@/ui",
    "@/app",
  ],
  "src/i18n/": ["react", "next", "@/ai", "@/server", "@/store", "@/ui", "@/app"],
  "src/ai/": ["react", "next", "firebase", "@/server", "@/store", "@/ui", "@/app"],
  "src/server/": ["react", "firebase", "@/store", "@/ui", "@/app"],
  "src/store/": ["@/ai", "@/server", "@/ui", "@/app"],
};

describe("conventions", () => {
  it("opens every module with a comment naming its single job", () => {
    const missing = files.filter((f) => {
      const lines = read(f)
        .split(/\r?\n/)
        .filter((l) => l.trim() !== "" && !/^["']use (client|server)["'];?$/.test(l.trim()));
      return !lines[0]?.trim().startsWith("/**");
    });
    expect(missing).toEqual([]);
  });

  it("keeps each layer independent of the layers above it", () => {
    const violations = Object.entries(FORBIDDEN).flatMap(([dir, banned]) =>
      production
        .filter((f) => f.startsWith(dir))
        .flatMap((f) =>
          importsOf(f)
            .filter((spec) => banned.some((b) => spec === b || spec.startsWith(`${b}/`)))
            .map((spec) => `${f} imports ${spec}`),
        ),
    );
    expect(violations).toEqual([]);
  });

  it("keeps production modules small enough to read in one sitting", () => {
    const large = production
      .filter((f) => !f.startsWith("src/i18n/"))
      .filter((f) => read(f).length > 6_500)
      .map((f) => `${f}: ${read(f).length} bytes`);
    expect(large).toEqual([]);
  });

  it("documents every exported function, constant and type", () => {
    const undocumented = production
      .filter((f) => !f.startsWith("src/i18n/") && !f.startsWith("src/app/"))
      .flatMap((f) => {
        const lines = read(f).split(/\r?\n/);
        return lines
          .map((line, i) => ({ line, i }))
          .filter(({ line }) =>
            /^export (async )?(function|const|class|interface|type) /.test(line),
          )
          .filter(({ i }) => !/(\*\/|^\s*\*|^\/\/)/.test(lines[i - 1]?.trim() ?? ""))
          .map(({ line }) => `${f}: ${line.slice(0, 60)}`);
      });
    expect(undocumented).toEqual([]);
  });
});
