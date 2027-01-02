import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAuth } from "firebase/auth";
import axios from "axios";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Crown,
  HelpCircle,
  ShieldCheck,
  TrendingUp,
  Star,
  Zap,
  CheckCircle2,
  FileText,
  User,
  Calculator,
  BookOpen,
  Info,
  ShoppingBag,
} from "lucide-react";

import Hero from "../components/hero/Hero";
import FounderBadge from "../components/hero/FounderBadge";
import AboutFounder from "../components/AboutFounder";
import WhatsAppButton from "../components/WhatsAppButton";
import NewsletterSignup from "../components/NewsletterSignup";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://stock-scorcher-backend.onrender.com";

// ==========================================
// FRAMER MOTION
// ==========================================
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
};

export default function Home() {
  const [isPartner, setIsPartner] = useState(false);
  const navigate = useNavigate();
  const auth = getAuth();

  useEffect(() => {
    const checkPartnerStatus = async (user) => {
      if (!user) {
        setIsPartner(false);
        return;
      }

      try {
        const token = await user.getIdToken();

        const res = await axios.get(
          `${API_BASE_URL}/api/partners/status/${user.uid}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setIsPartner(Boolean(res.data?.exists));
      } catch (err) {
        console.error("Partner status check failed:", err);
        setIsPartner(false);
      }
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      checkPartnerStatus(user);
    });

    return () => unsubscribe();
  }, [auth]);

  const handlePartnerClick = (e) => {
    e.preventDefault();

    if (isPartner) {
      navigate("/partner/dashboard");
    } else {
      navigate("/partner/apply");
    }
  };

  const featuredGuides = [
    {
      tag: "Risk Management",
      readTime: "4 min read",
      title: "The 1% Position Sizing Rule Every Indian Trader Needs",
      desc: "Learn how to calculate exact share quantity before entering a trade so one bad setup never wipes out your account.",
    },
    {
      tag: "Price Action",
      readTime: "5 min read",
      title: "Support, Resistance & False Breakouts Explained Simply",
      desc: "Stop getting trapped in retail fakeouts by reading volume confirmation and key higher-timeframe zones.",
    },
    {
      tag: "Swing Trading",
      readTime: "6 min read",
      title: "Step-by-Step Swing Trading Checklist for Working Traders",
      desc: "A clean daily routine to filter strong stocks, set stop-losses, and manage trades without watching charts all day.",
    },
  ];

  return (
    <>

      {/* Main Page */}
      <div className="min-h-screen bg-[#000000] text-white overflow-x-hidden selection:bg-yellow-500/30 selection:text-yellow-200 antialiased">
        <main>
          {/* ==========================================
              1. HERO SECTION
          ========================================== */}
          <section id="home">
            <Hero />
          </section>

          <FounderBadge />

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              DIGITAL STORE BANNER (LINKS TO /store)
          ========================================== */}
          <section className="pt-14 sm:pt-16 px-4 sm:px-6 max-w-6xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="rounded-[2rem] border border-yellow-400/30 bg-gradient-to-r from-[#171200] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[0_0_60px_rgba(250,204,21,0.10)]"
            >
              <div className="space-y-3 max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-400 text-black text-[11px] font-black uppercase tracking-widest">
                  <ShoppingBag size={14} />
                  Digital Store • ₹99 Bundle
                </span>

                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Ebook + Trading Journal sirf ₹99, saath me{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    Glossary
                  </span>
                </h2>

                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  Beginner Notes PDF aur ready Trading Journal template ek hi ₹99 bundle me, aur 30-word stock market glossary bilkul free — sab Digital Store page par.
                </p>
              </div>

              <Link
                to="/store"
                className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all shadow-[0_0_25px_rgba(250,204,21,0.25)] active:scale-95 shrink-0"
              >
                Open Digital Store
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </motion.div>
          </section>

          {/* ==========================================
              2. FREE TOOLS HUB BANNER (LINKS TO /free-tools)
          ========================================== */}
          <section className="py-14 sm:py-16 px-4 sm:px-6 max-w-6xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="rounded-[2rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[0_0_50px_rgba(250,204,21,0.05)]"
            >
              <div className="space-y-3 max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
                  <Calculator size={14} />
                  100% Free • No Login Required
                </span>

                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Free Trading Calculators &amp;{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    Risk Tools
                  </span>
                </h2>

                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  Access 12 free pro tools — Position Size, NSE &amp; F&amp;O Brokerage Calculator, Stock Average, Pivot &amp; Fibonacci Finder, Auto-Saved Trade Journal, Live Market Sessions &amp; Candlestick Cheat Sheets.
                </p>
              </div>

              <Link
                to="/free-tools"
                className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all shadow-[0_0_25px_rgba(250,204,21,0.2)] active:scale-95 shrink-0"
              >
                Explore Free Tools
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              3. ABOUT FOUNDER
          ========================================== */}
          <section id="about" className="py-20 sm:py-28 relative">
            <div className="absolute top-1/2 left-0 w-[600px] h-[600px] bg-yellow-500/5 rounded-full blur-[150px] pointer-events-none -translate-y-1/2" />

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{
                once: true,
                margin: "-100px",
              }}
              variants={fadeUp}
              className="relative z-10"
            >
              <AboutFounder />

              <div className="mt-14 flex justify-center px-4">
                <Link
                  to="/about"
                  className="group inline-flex items-center gap-3 rounded-2xl bg-[#0a0a0a] border border-white/5 hover:border-yellow-500/50 px-8 py-4 text-xs sm:text-sm font-bold text-white uppercase tracking-widest transition-all duration-300 hover:shadow-[0_0_30px_rgba(250,204,21,0.15)] active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                >
                  <User
                    size={18}
                    className="text-yellow-500 group-hover:scale-110 transition-transform"
                  />

                  <span>Explore Full Bio &amp; Story</span>

                  <ArrowRight
                    size={16}
                    className="text-yellow-500 group-hover:translate-x-1 transition-transform"
                  />
                </Link>
              </div>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              4. CORE PLATFORM FEATURES
          ========================================== */}
          <section className="py-24 sm:py-32 px-4 sm:px-6 max-w-7xl mx-auto relative">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="text-center max-w-3xl mx-auto mb-20 space-y-6 relative z-10"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[11px] font-black uppercase tracking-widest">
                <Zap size={14} />
                Why Choose Stock Scorcher
              </span>

              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
                Practical Trading Education,
                <br />
                <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                  Zero Hype
                </span>
              </h2>

              <p className="text-zinc-400 text-sm sm:text-lg font-medium max-w-2xl mx-auto leading-relaxed">
                Combine structured price action learning with AI-assisted
                scanners and strict risk management to build a repeatable
                trading process.
              </p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 relative z-10"
            >
              {[
                {
                  icon: TrendingUp,
                  title: "Price Action & Chart Patterns",
                  desc: "Understand candlestick structure, support-resistance zones, volume behavior, and clean breakout rules step by step.",
                },
                {
                  icon: Zap,
                  title: "AI Market Scanners",
                  desc: "Save hours of manual chart screening with AI-assisted technical scanners built to highlight key momentum setups for study.",
                  pulse: true,
                },
                {
                  icon: ShieldCheck,
                  title: "Risk & Psychology",
                  desc: "Build strict position sizing habits, stop-loss discipline, and emotional control to protect your capital in every market phase.",
                },
              ].map((feature, idx) => (
                <motion.div
                  key={idx}
                  variants={fadeUp}
                  className="group relative rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 transition-all duration-500 hover:border-yellow-500/30 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(250,204,21,0.05)] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-bl-full -z-10 group-hover:bg-yellow-500/10 transition-colors duration-500" />

                  <div className="h-14 w-14 rounded-2xl bg-black border border-white/10 flex items-center justify-center text-yellow-500 mb-8 group-hover:scale-110 group-hover:border-yellow-500/30 transition-all duration-500 shadow-lg">
                    <feature.icon
                      size={28}
                      className={feature.pulse ? "animate-pulse" : ""}
                    />
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {feature.title}
                  </h3>

                  <p className="text-zinc-400 text-sm mt-4 leading-relaxed font-medium group-hover:text-zinc-300 transition-colors">
                    {feature.desc}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              5. FEATURED COURSES
          ========================================== */}
          <section className="py-24 sm:py-32 px-4 sm:px-6 max-w-7xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8"
            >
              <div className="space-y-6">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[11px] font-black uppercase tracking-widest">
                  <Crown size={14} />
                  Structured Learning Modules
                </span>

                <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
                  Featured Trading{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    Courses
                  </span>
                </h2>

                <p className="text-zinc-400 text-sm sm:text-lg max-w-xl font-medium leading-relaxed">
                  Step-by-step video courses designed to help beginners and
                  active traders analyze charts independently.
                </p>
              </div>

              <Link
                to="/courses"
                className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 px-8 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest hover:bg-yellow-300 transition-all shadow-[0_0_20px_rgba(250,204,21,0.2)] active:scale-95 shrink-0"
              >
                View Pricing &amp; Syllabus
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
            >
              {/* Course Card 1 */}
              <motion.div
                variants={fadeUp}
                className="group rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 transition-all duration-500 hover:border-yellow-500/30 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(250,204,21,0.05)] flex flex-col justify-between relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
              >
                <div className="absolute top-0 right-0 w-40 h-40 bg-yellow-500/5 rounded-bl-full -z-10 group-hover:bg-yellow-500/10 transition-colors duration-500" />

                <div>
                  <span className="px-3.5 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[10px] font-black uppercase tracking-widest">
                    Most Popular
                  </span>

                  <h3 className="text-2xl font-black text-white group-hover:text-yellow-400 transition-colors mt-6 tracking-tight leading-snug">
                    Price Action &amp; Chart Pattern Mastery
                  </h3>

                  <p className="text-sm text-zinc-400 mt-4 font-medium leading-relaxed">
                    Learn to read candlestick structure, trend shifts, and
                    chart setups with clear, rule-based planning and risk limits.
                  </p>

                  <ul className="mt-8 space-y-4 text-sm text-zinc-300 font-semibold">
                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-yellow-500 shrink-0"
                      />
                      Candlestick Psychology &amp; Volume
                    </li>

                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-yellow-500 shrink-0"
                      />
                      Support &amp; Resistance Frameworks
                    </li>
                  </ul>
                </div>

                <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Beginner to Pro
                  </span>

                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-yellow-500 hover:text-yellow-400 uppercase tracking-widest"
                  >
                    See Syllabus
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </motion.div>

              {/* Course Card 2 */}
              <motion.div
                variants={fadeUp}
                className="group rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 transition-all duration-500 hover:border-blue-500/30 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(59,130,246,0.05)] flex flex-col justify-between relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
              >
                <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500/5 rounded-bl-full -z-10 group-hover:bg-blue-500/10 transition-colors duration-500" />

                <div>
                  <span className="px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
                    AI Assisted
                  </span>

                  <h3 className="text-2xl font-black text-white group-hover:text-blue-400 transition-colors mt-6 tracking-tight leading-snug">
                    AI Analysis &amp; Scanner Blueprint
                  </h3>

                  <p className="text-sm text-zinc-400 mt-4 font-medium leading-relaxed">
                    Learn how to combine automated AI screeners with rule-based
                    technical filters for stocks &amp; crypto analysis.
                  </p>

                  <ul className="mt-8 space-y-4 text-sm text-zinc-300 font-semibold">
                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-blue-500 shrink-0"
                      />
                      AI-Assisted Stock Scanners
                    </li>

                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-blue-500 shrink-0"
                      />
                      Rule-Based Trade Checklists
                    </li>
                  </ul>
                </div>

                <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Intermediate
                  </span>

                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-blue-500 hover:text-blue-400 uppercase tracking-widest"
                  >
                    See Syllabus
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </motion.div>

              {/* Course Card 3 */}
              <motion.div
                variants={fadeUp}
                className="group rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 transition-all duration-500 hover:border-green-500/30 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(34,197,94,0.05)] flex flex-col justify-between relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
              >
                <div className="absolute top-0 right-0 w-40 h-40 bg-green-500/5 rounded-bl-full -z-10 group-hover:bg-green-500/10 transition-colors duration-500" />

                <div>
                  <span className="px-3.5 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-black uppercase tracking-widest">
                    Mentorship
                  </span>

                  <h3 className="text-2xl font-black text-white group-hover:text-green-400 transition-colors mt-6 tracking-tight leading-snug">
                    Swing &amp; Intraday Masterclass
                  </h3>

                  <p className="text-sm text-zinc-400 mt-4 font-medium leading-relaxed">
                    Practical multi-timeframe swing and intraday case studies
                    backed by weekly live Q&amp;A sessions.
                  </p>

                  <ul className="mt-8 space-y-4 text-sm text-zinc-300 font-semibold">
                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-green-500 shrink-0"
                      />
                      Multi-Timeframe Chart Analysis
                    </li>

                    <li className="flex items-center gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-green-500 shrink-0"
                      />
                      Weekly Live Doubt Sessions
                    </li>
                  </ul>
                </div>

                <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Complete Track
                  </span>

                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-green-500 hover:text-green-400 uppercase tracking-widest"
                  >
                    See Syllabus
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              6. MEMBERSHIP & COMMUNITY
          ========================================== */}
          <section className="py-24 px-4 sm:px-6 max-w-7xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="relative rounded-[2.5rem] border border-yellow-500/20 bg-gradient-to-br from-[#1a1500] via-[#050505] to-[#0a0a0a] p-8 sm:p-14 md:p-20 overflow-hidden shadow-[0_0_80px_rgba(250,204,21,0.05)]"
            >
              <div className="absolute -right-20 -top-20 w-96 h-96 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />

              <div className="relative z-10 max-w-3xl space-y-8">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-xs font-black uppercase tracking-widest shadow-inner">
                  <Crown size={14} />
                  Pro Membership
                </span>

                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
                  Access AI Market Scanners &amp;{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    Learner Community
                  </span>
                </h2>

                <p className="text-zinc-300 text-sm sm:text-lg font-medium leading-relaxed max-w-2xl">
                  Get full access to AI chart scanners, trade journaling tools,
                  weekly market breakdown sessions, and direct Q&amp;A with Aman
                  Lohar.
                </p>

                <div className="pt-4 flex flex-wrap gap-4">
                  <Link
                    to="/membership"
                    className="group flex items-center gap-3 rounded-2xl bg-yellow-400 px-8 py-4 font-black text-black text-sm uppercase tracking-widest transition-all hover:bg-yellow-300 hover:scale-[1.02] shadow-[0_0_30px_rgba(250,204,21,0.2)] active:scale-95"
                  >
                    View Transparent Plans
                    <ArrowRight
                      size={18}
                      className="group-hover:translate-x-1 transition-transform"
                    />
                  </Link>
                </div>
              </div>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* ==========================================
              7. BLOG & MARKET INSIGHTS
          ========================================== */}
          <section className="py-24 sm:py-32 px-4 sm:px-6 max-w-7xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-8"
            >
              <div className="space-y-6">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-[11px] font-black uppercase tracking-widest">
                  <BookOpen size={14} className="text-yellow-500" />
                  Free Trading Guides
                </span>

                <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
                  Latest From Our{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    Blog
                  </span>
                </h2>

                <p className="text-zinc-400 text-sm sm:text-lg max-w-xl font-medium leading-relaxed">
                  Practical guides on trading psychology, position sizing, and
                  real chart setups — completely free to read.
                </p>
              </div>

              <Link
                to="/blog"
                className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0a0a0a] px-8 py-4 text-xs sm:text-sm font-bold text-white uppercase tracking-widest hover:bg-[#111] hover:border-yellow-500/30 transition-all shadow-xl active:scale-95 shrink-0"
              >
                <FileText size={16} className="text-yellow-500" />
                Read All Articles
                <ArrowRight
                  size={16}
                  className="text-yellow-500 group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </motion.div>

            {/* 3 Clean Preview Cards */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
            >
              {featuredGuides.map((post, idx) => (
                <motion.div
                  key={idx}
                  variants={fadeUp}
                  className="group rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 flex flex-col justify-between hover:border-yellow-500/30 hover:-translate-y-1.5 transition-all duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-5">
                      <span className="px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                        {post.tag}
                      </span>
                      <span className="text-zinc-500">{post.readTime}</span>
                    </div>

                    <h3 className="text-xl font-black text-white group-hover:text-yellow-400 transition-colors leading-snug">
                      {post.title}
                    </h3>

                    <p className="text-sm text-zinc-400 mt-4 leading-relaxed font-medium">
                      {post.desc}
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-white/5">
                    <Link
                      to="/blog"
                      className="inline-flex items-center gap-1.5 text-xs font-black text-yellow-500 hover:text-yellow-400 uppercase tracking-widest"
                    >
                      Read on Blog
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </section>

          {/* ==========================================
              8. PARTNER NETWORK
          ========================================== */}
          <section className="py-10 px-4 sm:px-6 max-w-7xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="rounded-[3rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-10 sm:p-20 text-center relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-yellow-500/5 rounded-full blur-[120px] pointer-events-none" />

              <span className="relative z-10 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-[11px] font-black uppercase tracking-widest mb-8 backdrop-blur-md">
                Growth Partner Network • Free Joining
              </span>

              <h2 className="relative z-10 text-4xl sm:text-5xl font-black tracking-tight mb-6">
                Earn Commissions by Sharing
                <br />
                <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                  Stock Scorcher
                </span>
              </h2>

              <p className="relative z-10 text-zinc-400 text-sm sm:text-lg max-w-3xl mx-auto font-medium mb-12 leading-relaxed">
                Are you a finance creator, educator, or student? Join our
                partner program for free, get your referral link, and earn
                transparent tier commissions on verified course enrollments — Gold (10%), Silver (20%), and Platinum (30%).
              </p>

              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={handlePartnerClick}
                  className="w-full sm:w-auto rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-8 py-4 text-sm font-black text-black uppercase tracking-widest transition-all shadow-[0_0_30px_rgba(250,204,21,0.2)] hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  {isPartner ? "Go to Partner Dashboard" : "Become a Partner"}
                </button>

                <Link
                  to="/partner/leaderboard"
                  className="w-full sm:w-auto rounded-2xl border border-white/10 bg-[#0a0a0a] hover:bg-[#111] px-8 py-4 text-sm font-bold text-white uppercase tracking-widest transition-all"
                >
                  View Leaderboard
                </Link>
              </div>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent mt-20" />

          {/* ==========================================
              9. STUDENT REVIEWS
          ========================================== */}
          <section className="py-24 sm:py-32 px-4 sm:px-6 max-w-7xl mx-auto text-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-[11px] font-black uppercase tracking-widest">
                Learner Feedback ⭐
              </span>

              <h2 className="text-4xl sm:text-5xl font-black tracking-tight mt-6">
                Course me kya seekhoge
              </h2>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left"
            >
              {[
                {
                  name: "Chart Reading",
                  course: "Price Action Basics",
                  text: "Support, resistance aur stop-loss placement saaf shabdon me — random emotional entries ki jagah samajhkar analysis.",
                },
                {
                  name: "Risk Management",
                  course: "Position Sizing & Rules",
                  text: "Trade se pehle quantity aur risk tay karna seekho, taaki ek galat setup account ko nuksan na pahunchaye.",
                },
                {
                  name: "Honest Education",
                  course: "No Tips, No Return Promises",
                  text: "Koi buy/sell call ya profit ka vaada nahi — sirf structured seekh, practice aur discipline.",
                },
              ].map((review, i) => (
                <motion.div
                  key={i}
                  variants={fadeUp}
                  className="rounded-[2rem] border border-white/5 bg-gradient-to-b from-[#0f0f0f] to-[#050505] p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-yellow-500/30 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex gap-1 text-yellow-500 mb-6">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} size={16} fill="currentColor" />
                      ))}
                    </div>

                    <p className="text-sm text-zinc-300 font-medium leading-relaxed italic">
                      "{review.text}"
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-white/5">
                    <p className="text-[11px] font-black text-yellow-500 uppercase tracking-widest">
                      — {review.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-semibold mt-1">
                      {review.course}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="mt-16"
            >
              <Link
                to="/reviews"
                className="group inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-zinc-400 hover:text-yellow-500 uppercase tracking-widest transition-colors"
              >
                Apna Honest Review Likho
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform text-yellow-500"
                />
              </Link>
            </motion.div>
          </section>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* Free Preview lead magnet */}
          <section className="py-14 sm:py-16 px-4 sm:px-6 max-w-6xl mx-auto">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="rounded-[2rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[0_0_50px_rgba(250,204,21,0.05)]"
            >
              <div className="space-y-3 max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
                  <BookOpen size={14} />
                  Free Classes • Day 1–3
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Course se pehle{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    pehle 3 din free
                  </span>{" "}
                  dekho
                </h2>
                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  Market basics, charts &amp; candlesticks, support-resistance
                  aur risk rules — login karke email se request bhejo, approval
                  ke baad Day 1–3 ki free video classes dekho.
                </p>
              </div>
              <Link
                to="/free-classes"
                className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all shadow-[0_0_25px_rgba(250,204,21,0.2)] active:scale-95 shrink-0"
              >
                Free Classes ke liye Request Karo
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </section>

          {/* Newsletter / email capture */}
          <NewsletterSignup />

          {/* ==========================================
              10. FAQ & HELP
          ========================================== */}
          <section className="py-24 sm:py-28 px-4 sm:px-6 max-w-4xl mx-auto text-center space-y-8">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
              Got Questions? We&apos;ve Got Answers
            </h2>

            <p className="text-zinc-400 text-sm sm:text-lg font-medium leading-relaxed">
              Explore our detailed FAQ center or talk to our support team
              directly.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/faq"
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0a0a0a] hover:bg-[#111] px-8 py-4 font-bold text-sm text-white transition-all active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
              >
                <HelpCircle size={18} className="text-yellow-500" />
                View FAQ Center
              </Link>

              <Link
                to="/contact"
                className="group flex items-center gap-3 rounded-2xl bg-yellow-400 px-8 py-4 font-black text-sm text-black hover:bg-yellow-300 transition-all shadow-[0_0_20px_rgba(250,204,21,0.2)] active:scale-95 uppercase tracking-widest"
              >
                Contact Support
                <ArrowRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </Link>
            </div>
          </section>

          {/* ==========================================
              11. EDUCATIONAL & NON-SEBI DISCLAIMER
          ========================================== */}
          <section className="pb-16 px-4 sm:px-6 max-w-6xl mx-auto">
            <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 sm:p-6 flex items-start gap-3.5 text-left">
              <Info size={18} className="text-yellow-500 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-400 leading-relaxed">
                <strong className="text-zinc-200">
                  Educational Disclaimer:
                </strong>{" "}
                Stock Scorcher is strictly an educational and technical analysis
                learning platform. We are{" "}
                <strong className="text-zinc-200">
                  not SEBI-registered investment advisors
                </strong>{" "}
                or research analysts. All courses, AI scanners, calculators, and
                blog guides are solely for learning purposes and are not
                buy/sell recommendations. Trading in stocks, crypto, and forex
                carries substantial risk of capital loss.
              </p>
            </div>
          </section>
        </main>

        {/* Floating WhatsApp Support Button */}
        <WhatsAppButton />
      </div>
    </>
  );
}