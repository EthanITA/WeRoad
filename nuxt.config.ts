import tailwindcss from "@tailwindcss/vite"

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  future: { compatibilityVersion: 5 },
  ssr: false,
  devtools: { enabled: true },
  app: {
    head: {
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      ],
    },
  },
  runtimeConfig: { public: { weroadUrl: "https://www.weroad.it/" } },
  modules: ["@comark/nuxt", "@pinia/nuxt"],
  css: ["~/assets/css/main.css"],
  vite: { plugins: [tailwindcss()] },
  typescript: { nodeTsConfig: { include: ["../scripts/**/*", "../drizzle.config.ts", "../evals/**/*"] } },
})
