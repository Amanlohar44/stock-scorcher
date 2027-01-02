import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks(id){ if(id.includes("node_modules/react")||id.includes("react-router")) return "react"; if(id.includes("node_modules/firebase")||id.includes("@firebase")) return "firebase"; if(id.includes("framer-motion")) return "motion"; } } },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",

      workbox: {
  cleanupOutdatedCaches: true,
  skipWaiting: true,
  clientsClaim: true,
  maximumFileSizeToCacheInBytes: 700 * 1024, globIgnores: ["**/Admin-*.js","**/Dashboard-*.js","**/AiMarketingCenter-*.js"],
},

      manifest: {
        name: "Stock Scorcher",
        short_name: "Stock Scorcher",
        description: "Stock market education in Hindi by Aman Lohar. Education only, no tips or return promises.",
        theme_color: "#000000",
        background_color: "#000000",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
  {
    src: "/icon-192.png",
    sizes: "192x192",
    type: "image/png",
  },
  {
    src: "/icon-512.png",
    sizes: "512x512",
    type: "image/png",
  },
],
      },
    }),
  ],
});