import React from "react";
import ReactDOM from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { registerSW } from "virtual:pwa-register";

import App from "./App";
import "./index.css";
import {
  cleanFreshParam,
  hardReloadOnceForChunkError,
} from "./utils/chunkReload";

cleanFreshParam();

// Deploy ke baad purana cached shell purana chunk hash mange to
// dynamic import fail hota hai. Us par ek baar cache-bypass hard
// reload karo (2 minute guard, infinite loop nahi).
window.addEventListener("vite:preloadError", (event) => {
  if (hardReloadOnceForChunkError(event.payload)) {
    event.preventDefault();
  }
});

window.addEventListener("unhandledrejection", (event) => {
  hardReloadOnceForChunkError(event.reason);
});

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateSW(true);
  },
  onRegisteredSW(_swUrl, registration) {
    // Khule hue purane tab me bhi naya version check hota rahe.
    if (registration) {
      setInterval(() => registration.update().catch(() => {}), 60 * 1000);
    }
  },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>
);