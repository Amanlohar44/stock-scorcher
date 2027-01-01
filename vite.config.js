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
  maximumFileSizeToCacheInBytes: 700 * 1024, globIgnores: ["**/Admin-*.js","**/Dashboard-*.js","**/AiMarketingCenter-*.js"],
},

      manifest: {
        name: "StockScorcher",
        short_name: "StockScorcher",
        description: "Learn Trading, Investing & AI Analysis",
        theme_color: "#000000",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
  {
    src: "/logo.png",
    sizes: "192x192",
    type: "image/png",
  },
  {
    src: "/logo.png",
    sizes: "512x512",
    type: "image/png",
  },
],
      },
    }),
  ],
});