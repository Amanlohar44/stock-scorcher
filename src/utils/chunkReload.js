// Deploy ke baad purana cached shell purane chunk hash mang sakta hai
// (jaise Admin-<purana-hash>.js jo server par ab hai hi nahi). Us case me
// dynamic import fail hota hai aur ErrorBoundary screen aa jati hai.
// Ye helper sirf usi chunk-load error par ek baar cache-bypass hard
// reload karta hai. Normal render error par auto reload kabhi nahi.

const GUARD_KEY = "ss-chunk-reload-at";
const GUARD_WINDOW_MS = 2 * 60 * 1000; // 2 minute me sirf ek auto reload

export function isChunkLoadError(error) {
  if (!error) return false;
  const name = String(error.name || "");
  const message = String(error.message || error || "");
  return (
    name === "ChunkLoadError" ||
    /failed to fetch dynamically imported module/i.test(message) ||
    /importing a module script failed/i.test(message) ||
    /loading chunk [\w-]+ failed/i.test(message) ||
    /unable to preload css/i.test(message) ||
    /dynamically imported module/i.test(message)
  );
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(resolve, ms)),
  ]).catch(() => undefined);
}

// Cache Storage + service worker saaf karke fresh page load karo.
// Firebase login (IndexedDB/localStorage) touch nahi hota, login bana rahega.
export async function forceHardReload() {
  try {
    if ("caches" in window) {
      const keys = await withTimeout(caches.keys(), 1500);
      if (Array.isArray(keys)) {
        await withTimeout(
          Promise.all(keys.map((key) => caches.delete(key))),
          1500
        );
      }
    }
  } catch {
    // Cache clear fail ho to bhi reload try karo.
  }

  try {
    if ("serviceWorker" in navigator) {
      const registrations = await withTimeout(
        navigator.serviceWorker.getRegistrations(),
        1500
      );
      if (Array.isArray(registrations)) {
        await withTimeout(
          Promise.all(
            registrations.map(async (registration) => {
              try {
                await registration.update();
              } catch {
                // Update fail ho to unregister karke fresh register hone do.
              }
              return registration.unregister();
            })
          ),
          2000
        );
      }
    }
  } catch {
    // Service worker step fail ho to bhi reload try karo.
  }

  const url = new URL(window.location.href);
  url.searchParams.set("_fresh", String(Date.now()));
  window.location.replace(url.toString());
}

// Chunk error par ek baar auto hard reload. Guard window ke andar
// dobara error aaye to false return karo taaki infinite loop na bane;
// tab ErrorBoundary ka manual RELOAD button dikhega.
export function hardReloadOnceForChunkError(error) {
  if (!isChunkLoadError(error)) return false;
  try {
    const last = Number(sessionStorage.getItem(GUARD_KEY) || 0);
    if (last && Date.now() - last < GUARD_WINDOW_MS) return false;
    sessionStorage.setItem(GUARD_KEY, String(Date.now()));
  } catch {
    // sessionStorage band ho to auto reload mat karo, loop ka risk hai.
    return false;
  }
  forceHardReload();
  return true;
}

// Hard reload ke baad URL me laga _fresh param saaf kar do.
export function cleanFreshParam() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("_fresh")) {
      url.searchParams.delete("_fresh");
      window.history.replaceState(null, "", url.toString());
    }
  } catch {
    // URL saaf na ho to koi nuksan nahi.
  }
}
