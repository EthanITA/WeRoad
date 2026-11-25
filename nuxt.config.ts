export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  future: { compatibilityVersion: 5 },
  ssr: false,
  devtools: { enabled: true },
  typescript: { nodeTsConfig: { include: ["../scripts/**/*", "../drizzle.config.ts", "../evals/**/*"] } },
})
