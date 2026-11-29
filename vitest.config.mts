import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.*",
        "src/app/**/page.tsx",
        "src/app/layout.tsx",
        "src/store/firebase.ts",
        "src/store/cloud.ts",
      ],
      // CI fails if any of these drops: every line, branch and function is exercised.
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
