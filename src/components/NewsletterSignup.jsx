import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      await addDoc(collection(db, "subscribers"), {
        email: cleanEmail,
        subscribedAt: serverTimestamp(),
        source: "Stock Scorcher Homepage",
      });
      setStatus("success");
      setMessage("You're in! Free learning updates will reach your inbox.");
      setEmail("");
    } catch (err) {
      console.error("Newsletter signup failed:", err);
      setStatus("error");
      setMessage("Could not subscribe right now. Please try again in a moment.");
    }
  };

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="rounded-[2rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 shadow-[0_0_50px_rgba(250,204,21,0.05)]">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
              <Mail size={14} /> Free Weekly Learning
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              One practical market lesson,{" "}
              <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                every week
              </span>
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
              Price action concepts, risk-management rules, and free-tool tips in
              simple Hindi + English. No tips, no return promises — only learning.
            </p>
          </div>

          <div>
            {status === "success" ? (
              <div className="flex items-start gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-5">
                <CheckCircle2 size={22} className="text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-green-300">{message}</p>
                  <Link
                    to="/free-tools"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-black text-yellow-400 uppercase tracking-widest hover:text-yellow-300"
                  >
                    Meanwhile, try the free tools <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="newsletter-email"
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
                      <ArrowRight size={16} />
                    )}
                    Join Free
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
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
