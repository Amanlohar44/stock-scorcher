import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

// Stock Scorcher theme: default DARK hai. User chahe to Light mode
// chun sakta hai, choice localStorage me save rehti hai.
// index.html ka inline script page paint hone se pehle hi
// <html> par "dark" / "light" class laga deta hai (flash nahi hota).
export const THEME_KEY = "stock-scorcher-theme";
const THEME_EVENT = "stock-scorcher-theme-change";

export function getTheme() {
  if (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("light")
  ) {
    return "light";
  }
  return "dark";
}

export function applyTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  const root = document.documentElement;
  root.classList.toggle("light", next === "light");
  root.classList.toggle("dark", next === "dark");
  root.style.colorScheme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // private mode wagera me save na ho to bhi toggle chalega
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", next === "light" ? "#ffffff" : "#000000");
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
  return next;
}

export default function ThemeToggle({ variant = "navbar" }) {
  const [theme, setTheme] = useState(getTheme);

  useEffect(() => {
    setTheme(getTheme());
    const sync = (event) => setTheme(event.detail || getTheme());
    const onStorage = (event) => {
      if (event.key === THEME_KEY) {
        applyTheme(event.newValue === "light" ? "light" : "dark");
      }
    };
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const isDark = theme === "dark";
  const label = isDark ? "Light mode karo" : "Dark mode karo";

  if (variant === "floating") {
    return (
      <button
        type="button"
        onClick={() => applyTheme(isDark ? "light" : "dark")}
        aria-label={label}
        aria-pressed={!isDark}
        title={label}
        className="fixed bottom-24 left-4 z-[90] flex items-center gap-2 rounded-full border border-yellow-500/40 bg-zinc-950 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-all hover:border-yellow-400 hover:text-yellow-400 active:scale-95 cursor-pointer lg:bottom-6"
      >
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
        {isDark ? "Light" : "Dark"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      aria-label={label}
      aria-pressed={!isDark}
      title={label}
      className="flex items-center justify-center rounded-xl border border-yellow-500/20 bg-zinc-950 p-2.5 text-yellow-400 shadow-lg transition-all hover:border-yellow-400 active:scale-95 cursor-pointer"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
