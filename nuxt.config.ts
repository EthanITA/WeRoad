import tailwindcss from "@tailwindcss/vite"

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  future: { compatibilityVersion: 5 },
  ssr: false,
  devtools: { enabled: true },
  app: {
    head: {
      meta: [{ name: "theme-color", content: "#ff4758" }],
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Google+Sans:opsz,wght,GRAD@17..18,400..700,0..120&display=swap",
        },
      ],
    },
  },
  runtimeConfig: { public: { weroadUrl: "https://www.weroad.com/" } },
  modules: ["@comark/nuxt", "@pinia/nuxt"],
  css: ["~/assets/css/main.css"],
  vite: {
    plugins: [
      // Tailwind compiles each Vue style block on its own, so @apply needs the theme referenced in every block.
      {
        name: "tailwind-reference",
        enforce: "pre",
        transform: {
          filter: { id: { include: /\.vue\?vue&type=style.*&lang\.css$/, exclude: /\/node_modules\// } },
          handler: (code) => `@reference "~/assets/css/main.css";\n${code}`,
        },
      },
      tailwindcss(),
    ],
  },
  typescript: { nodeTsConfig: { include: ["../scripts/**/*", "../drizzle.config.ts", "../evals/**/*"] } },
})
