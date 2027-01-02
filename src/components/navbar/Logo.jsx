import React, { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.png";

// Logo must always be visible on mobile. Use the bundled logo first,
// fall back to the stable public path, and finally to an "SC" badge
// so a stale cache / missing asset never leaves a blank space.
export default function Logo() {
  const [src, setSrc] = useState(logo);
  const [failed, setFailed] = useState(false);

  return (
    <Link
      to="/"
      className="flex items-center gap-3 group focus:outline-none"
      aria-label="Stock Scorcher Home"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black ring-1 ring-yellow-500/40">
        {failed ? (
          <span className="text-sm font-black text-yellow-400">SC</span>
        ) : (
          <img
            src={src}
            alt="Stock Scorcher Logo"
            width="48"
            height="48"
            loading="eager"
            onError={() => {
              if (src !== "/logo.png") setSrc("/logo.png");
              else setFailed(true);
            }}
            className="h-12 w-12 object-cover"
          />
        )}
      </span>

      <span className="leading-tight">
        <span className="block text-base sm:text-lg font-black tracking-wider bg-gradient-to-r from-yellow-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
          STOCK SCORCHER
        </span>
        <span className="block text-[10px] sm:text-xs font-semibold text-zinc-400 tracking-widest uppercase">
          Trading Education &amp; AI
        </span>
      </span>
    </Link>
  );
}
