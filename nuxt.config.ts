import tailwindcss from "@tailwindcss/vite"

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  future: { compatibilityVersion: 5 },
  ssr: false,
  devtools: { enabled: true },
  modules: ["@comark/nuxt", "@pinia/nuxt"],
  css: ["~/assets/css/main.css"],
  vite: { plugins: [tailwindcss()] },
  typescript: { nodeTsConfig: { include: ["../scripts/**/*", "../drizzle.config.ts", "../evals/**/*"] } },
})
