import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  LineChart,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

// Free Preview lead magnet.
//
// Data-exposure note: module documents in Firestore also contain the paid
// video/PDF links, and the client SDK cannot project only safe fields.
// This page therefore never reads the `modules` collection. It shows a
// static Day 1-3 syllabus preview (topics only) and a short written intro
// lesson after email capture, so no paid link ever reaches a visitor's
// browser.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UNLOCK_KEY = "ss_free_preview_unlocked";

const PREVIEW_DAYS = [
  {
    day: 1,
    title: "Stock Market Basics — Shuruaat Sahi Tarike Se",
    topic: "Market kaise kaam karta hai, Demat/Trading account, NSE-BSE basics",
    points: [
      "Share, index (Nifty/Sensex) aur market timings simple bhasha me",
      "Demat vs Trading account ka fark aur order types (market/limit)",
      "Beginner ki sabse common galtiyan jo pehle din se avoid karni hain",
    ],
  },
  {
    day: 2,
    title: "Charts & Candlesticks — Chart Padhna Seekho",
    topic: "Candlestick ka matlab, trend pehchanna, chart timeframes",
    points: [
      "Ek candle kya batati hai — open, high, low, close",
      "Uptrend, downtrend aur sideways market ko pehchanna",
      "Daily vs intraday timeframe kab use karein",
    ],
  },
  {
    day: 3,
    title: "Support, Resistance & Risk Basics",
    topic: "Key levels samajhna aur paisa bachane ke basic rules",
    points: [
      "Support aur resistance levels chart par kaise bante hain",
      "Stop-loss kya hota hai aur kyun zaroori hai",
      "Ek trade me kitna risk lein — position sizing ka basic rule",
    ],
  },
];

const INTRO_LESSON = [
  {
    heading: "Lesson 1: Pehle seekho, phir trade karo",
    body: "Stock market me paisa lagane se pehle ye samajhna zaroori hai ki market koi shortcut nahi hai. Pehle 3 din ka maksad sirf foundation banana hai — market kaise chalta hai, chart kaise padhte hain, aur risk kaise control karte hain. Bina foundation ke liya gaya har trade andaze par hota hai.",
  },
  {
    heading: "Lesson 2: Chart jhooth nahi bolta",
    body: "Candlestick chart price ki kahani batata hai. Green candle matlab buyers zyada active the, red candle matlab sellers. Trend ki direction samajhna hi pehla skill hai — trend ke against trade karna beginners ki sabse badi galti hoti hai.",
  },
  {
    heading: "Lesson 3: Risk pehle, profit baad me",
    body: "Professional traders pehle ye sochte hain ki galat hone par kitna nuksaan hoga. Ek aam rule hai: ek trade me apni total capital ka chhota hissa (jaise 1-2%) se zyada risk na lein. Stop-loss pehle se tay karna discipline hai, kamzori nahi.",
  },
];

export default function FreePreview() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(UNLOCK_KEY) === "1") setUnlocked(true);
    } catch {
      // storage unavailable — preview simply stays locked
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setStatus("error");
      setMessage("Sahi email address daalein.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      await addDoc(collection(db, "subscribers"), {
        email: cleanEmail,
        subscribedAt: serverTimestamp(),
        source: "Free Preview Day 1-3",
      });
      setStatus("success");
      setMessage("Ho gaya! Free preview unlock ho gaya hai, aur free weekly lesson bhi aapke email par aayega.");
      setEmail("");
      setUnlocked(true);
      try {
        localStorage.setItem(UNLOCK_KEY, "1");
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      console.error("Free preview signup failed:", err);
      setStatus("error");
      setMessage("Abhi signup nahi ho paya. Thodi der me dobara try karein.");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
            <Sparkles size={14} /> Free Preview • Day 1–3
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
            Course join karne se pehle,{" "}
            <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
              pehle 3 din ka preview
            </span>{" "}
            dekho
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
            Stock Scorcher ke structured course ke pehle 3 din me kya sikhaya
            jata hai — topics aur ek chhota intro lesson, bilkul free. No
            tips, no return promises — sirf education.
          </p>
        </div>

        {/* Day 1-3 syllabus preview */}
        <div className="mt-14 grid md:grid-cols-3 gap-6">
          {PREVIEW_DAYS.map((item) => (
            <article
              key={item.day}
              className="rounded-[1.75rem] border border-white/10 bg-zinc-950/90 p-6 space-y-4"
            >
              <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-yellow-400">
                <BookOpen size={14} /> Day {item.day}
              </span>
              <h2 className="text-lg font-black leading-snug">{item.title}</h2>
              <p className="text-zinc-400 text-sm font-medium leading-relaxed">
                {item.topic}
              </p>
              <ul className="space-y-2.5">
                {item.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-zinc-300">
                    <CheckCircle2 size={16} className="text-green-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* Email unlock / intro lesson */}
        <section className="mt-14 rounded-[2rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 shadow-[0_0_50px_rgba(250,204,21,0.05)]">
          {unlocked ? (
            <div className="space-y-8">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={24} className="text-green-400 shrink-0 mt-1" />
                <div>
                  <h2 className="text-2xl font-black">Free Intro Lesson Unlock Ho Gaya</h2>
                  {message && <p className="text-zinc-400 text-sm mt-1">{message}</p>}
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {INTRO_LESSON.map((lesson) => (
                  <article key={lesson.heading} className="rounded-2xl border border-white/10 bg-black/60 p-5 space-y-3">
                    <h3 className="font-black text-yellow-300">{lesson.heading}</h3>
                    <p className="text-zinc-300 text-sm leading-relaxed">{lesson.body}</p>
                  </article>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 rounded-2xl border border-white/10 bg-black/60 p-5">
                <p className="text-zinc-300 text-sm font-medium leading-relaxed max-w-xl">
                  Ye sirf shuruaat hai. Poore course me 21 structured modules,
                  PDF notes aur live doubt sessions milte hain — step by step,
                  Hindi + English me.
                </p>
                <Link
                  to="/courses"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95 shrink-0"
                >
                  Full Course Dekho <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
                  <Lock size={14} /> Free Intro Lesson
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Email daalo, intro lesson{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    free unlock
                  </span>{" "}
                  karo
                </h2>
                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  3 chhote lessons — market basics, chart reading aur risk
                  rules. Saath me har hafte ek free practical lesson email par
                  milega. Spam nahi, tips nahi.
                </p>
              </div>
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="free-preview-email" className="sr-only">
                  Email address
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="free-preview-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === "error") setStatus("idle");
                    }}
                    className="flex-1 rounded-2xl bg-black border border-white/10 px-5 py-4 text-sm text-white placeholder:text-zinc-500 focus:border-yellow-400 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
                  >
                    {status === "loading" ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Mail size={16} />
                    )}
                    Unlock Free
                  </button>
                </div>
                {status === "error" && (
                  <p role="alert" className="mt-3 text-xs font-semibold text-red-400">
                    {message}
                  </p>
                )}
                <p className="mt-3 text-[11px] text-zinc-500 font-medium">
                  Free forever. Unsubscribe anytime. We never sell your email.
                </p>
              </form>
            </div>
          )}
        </section>

        {/* Trust + CTA */}
        <div className="mt-12 grid sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 space-y-2">
            <LineChart className="mx-auto text-yellow-400" size={22} />
            <p className="text-sm font-bold">21 Structured Modules</p>
            <p className="text-zinc-500 text-xs">Day-by-day syllabus, basics se price action tak</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 space-y-2">
            <ShieldCheck className="mx-auto text-yellow-400" size={22} />
            <p className="text-sm font-bold">Education Only</p>
            <p className="text-zinc-500 text-xs">No buy/sell tips, no return guarantees</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 space-y-2">
            <BookOpen className="mx-auto text-yellow-400" size={22} />
            <p className="text-sm font-bold">Hindi + English</p>
            <p className="text-zinc-500 text-xs">Simple bhasha me, beginners ke liye</p>
          </div>
        </div>

        <div className="mt-12 text-center space-y-4">
          <Link
            to="/courses"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-8 py-4 text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95"
          >
            Full Course &amp; Syllabus Dekho <ArrowRight size={16} />
          </Link>
          <p className="text-[11px] text-zinc-500 max-w-2xl mx-auto leading-relaxed">
            Educational content only, not financial advice. Stock Scorcher is
            not a SEBI-registered investment advisor and does not provide
            buy/sell calls or assured profits. Market me risk hota hai —
            seekh kar, samajh kar hi aage badhein.
          </p>
        </div>
      </main>
    </div>
  );
}
