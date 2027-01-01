import React from "react";
import { ArrowRight, Sparkles, Zap, ShieldCheck, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import Badge from "../ui/Badge";

export default function HeroLeft() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65 }}
      className="flex-1 flex flex-col items-center text-center pb-6"
    >
      <Badge color="gold">
        <Sparkles size={15} className="mr-2 text-yellow-400 animate-pulse shrink-0" />
        Stock Market Education • No Tips, No Return Promises
      </Badge>

      <h1 className="mt-5 text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.08]">
        Trade with <span className="text-white">Clarity &amp; Discipline</span>

        <span className="mt-2 block bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-sm">
          Stocks • Crypto • Forex
        </span>

        <span className="mt-2 block text-zinc-300 text-2xl sm:text-4xl font-extrabold">
          Learn Charts, Risk & Discipline.
        </span>
      </h1>

      <p className="mt-4 max-w-2xl text-sm sm:text-lg leading-relaxed text-zinc-400 font-light">
        Structured price-action lessons, AI-assisted chart study tools, and strict risk management — so you learn to analyze charts yourself. Educational content only, not financial advice.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/courses"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 px-7 py-3.5 text-sm font-extrabold text-black transition-all duration-300 hover:scale-105 hover:bg-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.3)]"
        >
          View Courses & Syllabus
          <ArrowRight size={18} />
        </Link>

        <Link
          to="/free-tools"
          className="inline-flex items-center justify-center gap-2.5 rounded-2xl border border-yellow-400/30 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:scale-105 hover:border-yellow-400 hover:text-yellow-400"
        >
          <span>Free Trading Tools</span>
          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black uppercase text-black">
            12 FREE
          </span>
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3 px-4">
        <Badge color="green">
          <Zap size={14} className="mr-1.5 text-green-400 shrink-0" />
          AI-Assisted Study Tools
        </Badge>

        <Badge color="blue">
          <ShieldCheck size={14} className="mr-1.5 text-blue-400 shrink-0" />
          Rule-Based Risk Tools
        </Badge>

        <Badge>
          <GraduationCap size={14} className="mr-1.5 text-yellow-400 shrink-0" />
          Live Doubt Sessions
        </Badge>
      </div>
    </motion.div>
  );
}
