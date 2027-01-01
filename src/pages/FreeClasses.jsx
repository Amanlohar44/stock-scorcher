import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  LogIn,
  Mail,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  UserPlus,
  XCircle,
} from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebase";

// Free Classes access flow (Aman ki requirement):
// 1. User pehle website me login kare.
// 2. Email daal kar free class access ki request bheje
//    (Firestore: freeClassRequests, status = pending).
// 3. Admin approve kare to Day 1-3 ki free class videos khul jati hain.
//
// Security note: `modules` collection tabhi fetch hoti hai jab user ki
// request approved ho, isliye logged-out / pending / rejected user ke
// browser tak video links nahi aate. Lekin asal suraksha Firestore Rules
// se aati hai — agar rules `modules` par public read allow karte hain to
// koi bhi direct query se links nikaal sakta hai. Rules me modules read
// sirf enrolled/approved users tak seemit karna zaroori hai (report dekho).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FREE_DAYS = [
  {
    day: 1,
    title: "Stock Market Basics — Shuruaat Sahi Tarike Se",
    topic: "Market kaise kaam karta hai, Demat/Trading account, NSE-BSE basics",
  },
  {
    day: 2,
    title: "Charts & Candlesticks — Chart Padhna Seekho",
    topic: "Candlestick ka matlab, trend pehchanna, chart timeframes",
  },
  {
    day: 3,
    title: "Support, Resistance & Risk Basics",
    topic: "Key levels samajhna aur paisa bachane ke basic rules",
  },
];

function toEmbedUrl(video) {
  if (!video) return "";
  const url = String(video).trim();
  if (url.includes("youtube.com/embed/")) return url;
  if (url.includes("watch?v=")) {
    const id = url.split("watch?v=")[1].split("&")[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  if (url.includes("youtu.be/")) {
    const id = url.split("youtu.be/")[1].split("?")[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  if (url.includes("youtube.com/shorts/")) {
    const id = url.split("youtube.com/shorts/")[1].split("?")[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  return url;
}

function requestTime(req) {
  const t = req?.requestedAt;
  if (!t) return 0;
  if (typeof t.toMillis === "function") return t.toMillis();
  const parsed = new Date(t).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export default function FreeClasses() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [request, setRequest] = useState(null); // latest freeClassRequests doc
  const [requestLoading, setRequestLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState(""); // success | error
  const [classes, setClasses] = useState([]);
  const [classesLoading, setClassesLoading] = useState(false);
  const [classesError, setClassesError] = useState("");
  const [activeDay, setActiveDay] = useState(1);

  // Login state + user ki apni request status
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      setRequest(null);
      setClasses([]);
      if (!currentUser) return;
      setEmail(currentUser.email || "");
      setName(currentUser.displayName || "");
      setRequestLoading(true);
      try {
        const snap = await getDocs(
          query(collection(db, "freeClassRequests"), where("uid", "==", currentUser.uid))
        );
        const mine = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => requestTime(b) - requestTime(a));
        setRequest(mine[0] || null);
      } catch (err) {
        console.error("Free class request status load failed:", err);
        setMessageType("error");
        setMessage("Aapki request ka status load nahi ho paya. Page refresh karke dobara try karein.");
      } finally {
        setRequestLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Approved hone par hi Day 1-3 modules fetch karo (video links tabhi aayenge)
  useEffect(() => {
    if (!user || request?.status !== "approved") return;
    let cancelled = false;
    (async () => {
      setClassesLoading(true);
      setClassesError("");
      try {
        const snap = await getDocs(
          query(collection(db, "modules"), where("day", "in", [1, 2, 3]))
        );
        const data = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((m) => [1, 2, 3].includes(Number(m.day)))
          .sort((a, b) => Number(a.day) - Number(b.day));
        if (!cancelled) {
          setClasses(data);
          if (data.length) setActiveDay(Number(data[0].day));
        }
      } catch (err) {
        console.error("Free classes load failed:", err);
        if (!cancelled) {
          setClassesError("Free classes load nahi ho payi. Thodi der me page refresh karein.");
        }
      } finally {
        if (!cancelled) setClassesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, request?.status]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      setMessageType("error");
      setMessage("Sahi email address daalein.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      // Duplicate pending/approved request rokna — submit se pehle dobara check
      const snap = await getDocs(
        query(collection(db, "freeClassRequests"), where("uid", "==", user.uid))
      );
      const mine = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const existing = mine
        .filter((r) => r.status === "pending" || r.status === "approved")
        .sort((a, b) => requestTime(b) - requestTime(a))[0];
      if (existing) {
        setRequest(existing);
        setMessageType("success");
        setMessage(
          existing.status === "approved"
            ? "Aapki free class access pehle se approved hai."
            : "Aapki request pehle se pending hai. Approval ke baad free classes khul jayengi."
        );
        return;
      }
      const docRef = await addDoc(collection(db, "freeClassRequests"), {
        uid: user.uid,
        email: cleanEmail,
        name: cleanName,
        status: "pending",
        requestedAt: serverTimestamp(),
      });
      setRequest({
        id: docRef.id,
        uid: user.uid,
        email: cleanEmail,
        name: cleanName,
        status: "pending",
        requestedAt: new Date(),
      });
      setMessageType("success");
      setMessage("Request bhej di gayi hai! Approval milte hi Day 1–3 ki free classes yahi khul jayengi.");
      // Weekly free lesson list me bhi jodo (best effort — request isse fail nahi hogi)
      try {
        await addDoc(collection(db, "subscribers"), {
          email: cleanEmail,
          subscribedAt: serverTimestamp(),
          source: "Free Classes Request",
        });
      } catch (subErr) {
        console.warn("Subscriber add failed (request saved):", subErr);
      }
    } catch (err) {
      console.error("Free class request failed:", err);
      setMessageType("error");
      setMessage("Request nahi bhej payi. Thodi der me dobara try karein.");
    } finally {
      setSubmitting(false);
    }
  };

  const status = request?.status;
  const activeClass = classes.find((c) => Number(c.day) === activeDay);

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
            <Sparkles size={14} /> Free Classes • Day 1–3
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
            Pehle 3 din ki classes{" "}
            <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
              bilkul free
            </span>{" "}
            dekho
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
            Login karo, email daal kar request bhejo — approval milte hi
            Day 1–3 ki free video classes khul jayengi. No tips, no return
            promises — sirf education.
          </p>
          {/* Steps */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-black uppercase tracking-widest text-zinc-400">
            <span className="px-3 py-1.5 rounded-full border border-white/10 bg-zinc-950">1. Login</span>
            <ArrowRight size={14} className="text-yellow-400" />
            <span className="px-3 py-1.5 rounded-full border border-white/10 bg-zinc-950">2. Email se Request</span>
            <ArrowRight size={14} className="text-yellow-400" />
            <span className="px-3 py-1.5 rounded-full border border-white/10 bg-zinc-950">3. Approval</span>
            <ArrowRight size={14} className="text-yellow-400" />
            <span className="px-3 py-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-400">4. Free Classes Dekho</span>
          </div>
        </div>

        {/* Day 1-3 topics (static — koi video link nahi) */}
        <div className="mt-14 grid md:grid-cols-3 gap-6">
          {FREE_DAYS.map((item) => (
            <article
              key={item.day}
              className="rounded-[1.75rem] border border-white/10 bg-zinc-950/90 p-6 space-y-4"
            >
              <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-yellow-400">
                <BookOpen size={14} /> Day {item.day} • Free Class
              </span>
              <h2 className="text-lg font-black leading-snug">{item.title}</h2>
              <p className="text-zinc-400 text-sm font-medium leading-relaxed">{item.topic}</p>
              <p className="flex items-center gap-2 text-xs font-bold text-zinc-500">
                {status === "approved" ? (
                  <>
                    <PlayCircle size={16} className="text-green-400" /> Neeche video unlocked hai
                  </>
                ) : (
                  <>
                    <Lock size={14} className="text-yellow-400" /> Approval ke baad video khulega
                  </>
                )}
              </p>
            </article>
          ))}
        </div>

        {/* Access section */}
        <section className="mt-14 rounded-[2rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-10 shadow-[0_0_50px_rgba(250,204,21,0.05)]">
          {authLoading || requestLoading ? (
            <div className="flex items-center justify-center gap-3 py-10 text-zinc-400 text-sm font-bold">
              <Loader2 size={20} className="animate-spin text-yellow-400" />
              Loading...
            </div>
          ) : !user ? (
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
                  <Lock size={14} /> Login Zaroori Hai
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Free classes ke liye pehle{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    login karo
                  </span>
                </h2>
                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  Account bana kar login karo, phir email daal kar request
                  bhejo. Approval milte hi Day 1–3 ki free video classes
                  khul jayengi.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95"
                >
                  <LogIn size={16} /> Login Karo
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-yellow-500/40 hover:bg-yellow-500/10 px-7 py-4 text-xs sm:text-sm font-black text-yellow-400 uppercase tracking-widest transition-all active:scale-95"
                >
                  <UserPlus size={16} /> Naya Account Banao
                </Link>
                <p className="text-[11px] text-zinc-500 font-medium text-center">
                  Login ke baad isi page par wapas aakar request bhejni hai.
                </p>
              </div>
            </div>
          ) : status === "approved" ? (
            <div className="space-y-8">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={24} className="text-green-400 shrink-0 mt-1" />
                <div>
                  <h2 className="text-2xl font-black">Free Classes Unlock Ho Gayi Hain</h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Aapki request approved hai. Day 1–3 ki classes neeche dekho.
                  </p>
                </div>
              </div>

              {classesLoading ? (
                <div className="flex items-center justify-center gap-3 py-10 text-zinc-400 text-sm font-bold">
                  <Loader2 size={20} className="animate-spin text-yellow-400" />
                  Classes load ho rahi hain...
                </div>
              ) : classesError ? (
                <p role="alert" className="text-sm font-semibold text-red-400">{classesError}</p>
              ) : classes.length === 0 ? (
                <p className="text-zinc-400 text-sm font-medium">
                  Abhi free classes publish nahi hui hain. Thodi der me dobara check karein.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3">
                    {classes.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => setActiveDay(Number(cls.day))}
                        className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${
                          activeDay === Number(cls.day)
                            ? "bg-yellow-400 text-black"
                            : "border border-white/10 bg-black text-zinc-300 hover:border-yellow-500/40"
                        }`}
                      >
                        Day {cls.day}
                      </button>
                    ))}
                  </div>
                  {activeClass && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-black">
                        Day {activeClass.day}: {activeClass.title}
                      </h3>
                      {toEmbedUrl(activeClass.video) ? (
                        <div className="aspect-video w-full rounded-3xl overflow-hidden border border-yellow-500/30 bg-black">
                          <iframe
                            src={toEmbedUrl(activeClass.video)}
                            title={`Day ${activeClass.day} Free Class`}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <p className="text-zinc-400 text-sm font-medium">
                          Is din ka video abhi available nahi hai.
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 rounded-2xl border border-white/10 bg-black/60 p-5">
                <p className="text-zinc-300 text-sm font-medium leading-relaxed max-w-xl">
                  Free classes pasand aayi? Poore course me 21 structured
                  modules, PDF notes aur live doubt sessions milte hain.
                </p>
                <Link
                  to="/courses"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95 shrink-0"
                >
                  Full Course Dekho <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          ) : status === "pending" ? (
            <div className="text-center space-y-4 py-6">
              <Clock size={40} className="mx-auto text-yellow-400" />
              <h2 className="text-2xl font-black">Request Pending Hai</h2>
              <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed max-w-xl mx-auto">
                Aapki free class request mil gayi hai
                {request?.email ? (
                  <>
                    {" "}(<span className="text-yellow-300 font-bold">{request.email}</span>)
                  </>
                ) : null}
                . Approval milte hi Day 1–3 ki free classes isi page par
                khul jayengi. Dobara request bhejne ki zaroorat nahi hai.
              </p>
              {message && (
                <p className={`text-xs font-semibold ${messageType === "error" ? "text-red-400" : "text-green-400"}`}>
                  {message}
                </p>
              )}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
                  <Mail size={14} /> Free Class Request
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Email daalo,{" "}
                  <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                    request bhejo
                  </span>
                </h2>
                <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
                  Aap login ho. Apna naam aur email confirm karke request
                  bhejo — approval ke baad Day 1–3 ki free video classes
                  khul jayengi.
                </p>
                {status === "rejected" && (
                  <p className="flex items-start gap-2 text-sm font-semibold text-red-400">
                    <XCircle size={18} className="shrink-0 mt-0.5" />
                    Pichli request approve nahi ho payi. Sahi detail ke saath
                    dobara request bhej sakte ho.
                  </p>
                )}
              </div>
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <label htmlFor="free-class-name" className="sr-only">Naam</label>
                <input
                  id="free-class-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Aapka naam"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl bg-black border border-white/10 px-5 py-4 text-sm text-white placeholder:text-zinc-500 focus:border-yellow-400 outline-none"
                />
                <label htmlFor="free-class-email" className="sr-only">Email address</label>
                <input
                  id="free-class-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (messageType === "error") setMessage("");
                  }}
                  className="w-full rounded-2xl bg-black border border-white/10 px-5 py-4 text-sm text-white placeholder:text-zinc-500 focus:border-yellow-400 outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Mail size={16} />
                  )}
                  Free Classes ke liye Request Bhejo
                </button>
                {message && (
                  <p
                    role={messageType === "error" ? "alert" : undefined}
                    className={`text-xs font-semibold ${messageType === "error" ? "text-red-400" : "text-green-400"}`}
                  >
                    {message}
                  </p>
                )}
                <p className="text-[11px] text-zinc-500 font-medium">
                  Request ke saath weekly free lesson bhi email par milega.
                  Spam nahi, tips nahi.
                </p>
              </form>
            </div>
          )}
        </section>

        {/* Trust + CTA */}
        <div className="mt-12 grid sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 space-y-2">
            <PlayCircle className="mx-auto text-yellow-400" size={22} />
            <p className="text-sm font-bold">Day 1–3 Free Videos</p>
            <p className="text-zinc-500 text-xs">Approval ke baad, bina paisa lagaye</p>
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
