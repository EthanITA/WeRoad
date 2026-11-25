import { defineVitestProject } from "@nuxt/test-utils/config"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    projects: [
      { test: { name: "server", include: ["server/**/*.test.ts", "evals/**/*.test.ts"], environment: "node" } },
      await defineVitestProject({ test: { name: "app", include: ["app/**/*.test.ts"], environment: "nuxt" } }),
    ],
  },
})
