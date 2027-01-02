import React from "react";

// Safety net: a crash in one part (e.g. mobile menu) must never
// turn the whole page white. Show a small dark fallback instead.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 bg-[#030303] px-6 text-center text-white">
          <p className="text-sm font-bold">Kuch gadbad ho gayi. Page dobara load karo.</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-black"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
