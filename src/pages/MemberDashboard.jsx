import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Crown, CreditCard, Link as LinkIcon, Users,
  Download, CheckCircle2, Copy, Wallet,
  Activity, AlertTriangle, History, X, IndianRupee,
  GraduationCap, PlayCircle, Bookmark, NotebookPen,
  BadgeCheck, MailWarning, LifeBuoy, MessageCircle,
  RefreshCw, Sparkles, Clock3, ReceiptText,
} from "lucide-react";
import {
  doc, getDoc, collection, getDocs, query, where,
} from "firebase/firestore";
import axios from "axios";
import { PARTNER_API_BASE_URL, partnerReferralLink } from "../utils/partner";
import { onAuthStateChanged, sendEmailVerification } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import { auth, db } from "../firebase";
import MemberSidebar from "../components/member/MemberSidebar";
import MemberTopbar from "../components/member/MemberTopbar";

// Membership Dashboard — har section real data se chalta hai:
// memberships/{uid}, purchases/{uid}, progress/{uid}, users/{uid}
// (watchlist + paperTrading field), notes (userId), partners/{uid},
// affiliates/{uid}, withdrawals (backend), free-classes status (backend).
// Koi fake/demo number nahi dikhta; data na ho to honest empty state.

const TOTAL_MODULES_FALLBACK = 21;
const WHATSAPP_SUPPORT = "https://wa.me/917568216451?text=" +
  encodeURIComponent("Namaste, mujhe Stock Scorcher membership me madad chahiye.");

function toDate(value) {
  if (!value) return null;
  const d = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDate(value) {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatINR(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "₹0";
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

const ACTIVE_STATUSES = ["active", "ACTIVE", "Active"];
const PAID_STATUSES = ["paid", "PAID", "Paid"];

export default function MemberDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [userData, setUserData] = useState(null);
  const [membership, setMembership] = useState(null);
  const [purchase, setPurchase] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [totalModules, setTotalModules] = useState(TOTAL_MODULES_FALLBACK);
  const [partner, setPartner] = useState(null);
  const [affiliate, setAffiliate] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [legacyInvoices, setLegacyInvoices] = useState([]);
  const [notesCount, setNotesCount] = useState(0);
  const [freeClass, setFreeClass] = useState(undefined); // undefined=loading, null=koi request nahi
  const [freeClassError, setFreeClassError] = useState(false);

  const [openSidebar, setOpenSidebar] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [copied, setCopied] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawUpi, setWithdrawUpi] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setLoading(false);
        navigate("/login");
        return;
      }
      setUser(currentUser);
      setLoading(true);
      setLoadError("");

      const uid = currentUser.uid;
      const get = (ref) => getDoc(ref).then((s) => (s.exists() ? s.data() : null));
      const results = await Promise.allSettled([
        get(doc(db, "users", uid)),
        get(doc(db, "memberships", uid)),
        get(doc(db, "purchases", uid)),
        get(doc(db, "progress", uid)),
        get(doc(db, "partners", uid)),
        get(doc(db, "affiliates", uid)),
        get(doc(db, "paperTrading", uid)),
        getDocs(query(collection(db, "notes"), where("userId", "==", uid))),
        getDocs(collection(db, "users", uid, "invoices")),
        getDocs(collection(db, "users", uid, "watchlist")),
      ]);
      if (cancelled) return;
      const val = (i, fallback = null) =>
        results[i].status === "fulfilled" ? results[i].value : fallback;

      const userDoc = val(0);
      const membershipDoc = val(1);
      const purchaseDoc = val(2);
      setUserData(userDoc);
      setMembership(membershipDoc);
      setPurchase(purchaseDoc);
      setProgressData(val(3));
      setPartner(val(4));
      setAffiliate(val(5));
      const paperDoc = val(6);
      if (paperDoc && !userDoc?.paperTrading) {
        setUserData((prev) => ({ ...(prev || {}), paperTrading: paperDoc }));
      }
      setNotesCount(results[7].status === "fulfilled" ? results[7].value.size : 0);
      setLegacyInvoices(
        results[8].status === "fulfilled"
          ? results[8].value.docs.map((d) => ({ id: d.id, ...d.data() }))
          : []
      );
      if (!Array.isArray(userDoc?.watchlist) && results[9].status === "fulfilled") {
        setUserData((prev) => ({
          ...(prev || {}),
          watchlist: results[9].value.docs.map((d) => d.data()),
        }));
      }
      if (results.slice(0, 6).every((r) => r.status === "rejected")) {
        setLoadError("Dashboard ka data load nahi ho paya. Internet check karke dobara try karein.");
      }

      // Entitled user ke liye asal module count (progress % sahi rahe).
      const expiry = toDate(membershipDoc?.expiryDate || membershipDoc?.expiresAt);
      const entitled =
        currentUser.email === "stockscorcher@gmail.com" ||
        (purchaseDoc?.purchased === true && PAID_STATUSES.includes(purchaseDoc?.paymentStatus)) ||
        (ACTIVE_STATUSES.includes(membershipDoc?.status) && (!expiry || expiry > new Date()));
      if (entitled) {
        try {
          const mods = await getDocs(collection(db, "modules"));
          if (!cancelled && mods.size > 0) setTotalModules(mods.size);
        } catch { /* fallback 21 rahega */ }
      }

      // Backend: free class status + withdrawal history (cold start ho
      // sakta hai, isliye page inke bina bhi khul jata hai).
      try {
        const token = await currentUser.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };
        const [fc, wd] = await Promise.allSettled([
          axios.get(`${PARTNER_API_BASE_URL}/api/free-classes/my-status`, { headers }),
          axios.get(`${PARTNER_API_BASE_URL}/api/partners/withdrawals`, { headers }),
        ]);
        if (cancelled) return;
        if (fc.status === "fulfilled") {
          setFreeClass(fc.value.data?.request || null);
          setFreeClassError(false);
        } else {
          setFreeClass(null);
          setFreeClassError(true);
        }
        if (wd.status === "fulfilled" && Array.isArray(wd.value.data)) {
          setWithdrawals(wd.value.data);
        }
      } catch {
        if (!cancelled) { setFreeClass(null); setFreeClassError(true); }
      }

      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; unsubscribeAuth(); };
  }, [navigate, reloadKey]);

  // ---------- derived real state ----------
  const membershipExpiry = toDate(membership?.expiryDate || membership?.expiresAt);
  const membershipStart = toDate(membership?.purchasedAt || membership?.createdAt);
  const membershipActive =
    ACTIVE_STATUSES.includes(membership?.status) &&
    (!membershipExpiry || membershipExpiry > new Date());
  const daysRemaining = membershipExpiry
    ? Math.ceil((membershipExpiry - new Date()) / 86400000)
    : null;
  const expiringSoon = membershipActive && daysRemaining !== null && daysRemaining <= 7;

  const paidCourse =
    purchase?.purchased === true && PAID_STATUSES.includes(purchase?.paymentStatus);
  const pendingPurchase = Boolean(purchase) && !paidCourse;
  const isAdmin = user?.email === "stockscorcher@gmail.com";
  const entitled = isAdmin || paidCourse || membershipActive;
  const isFreeUser = !entitled && !membership;

  const completedLessons = Array.isArray(progressData?.completedLessons)
    ? [...new Set(progressData.completedLessons)].filter(
        (i) => Number.isInteger(i) && i >= 0 && i < totalModules
      )
    : [];
  const progressPercent = totalModules
    ? Math.min(100, Math.round((completedLessons.length / totalModules) * 100))
    : 0;
  const quizCount = progressData?.quizResults
    ? Object.keys(progressData.quizResults).length
    : 0;

  const watchlistCount = Array.isArray(userData?.watchlist) ? userData.watchlist.length : 0;
  const paper = userData?.paperTrading || null;
  const paperHoldings = paper
    ? Array.isArray(paper.portfolio)
      ? paper.portfolio
      : paper.portfolio && typeof paper.portfolio === "object"
        ? Object.values(paper.portfolio)
        : Array.isArray(paper.holdings) ? paper.holdings : []
    : [];
  const paperValue = paper
    ? Number(paper.balance || 0) +
      paperHoldings.reduce(
        (sum, h) => sum + Number(h?.quantity || h?.qty || 0) *
          Number(h?.currentPrice || h?.averageBuyPrice || h?.avgPrice || 0),
        0
      )
    : null;

  const receipts = useMemo(() => {
    const list = [];
    if (paidCourse) {
      list.push({
        id: purchase.paymentId || "course-purchase",
        plan: purchase.planName || "Stock Scorcher Course",
        amount: purchase.paidAmount ?? purchase.course ?? purchase.amount ?? purchase.originalPrice,
        date: purchase.purchasedAt,
        status: "Paid",
        kind: "Course",
      });
    }
    if (membership && (membership.paidAmount || membership.paymentId)) {
      list.push({
        id: membership.paymentId || "membership",
        plan: `Membership — ${membership.plan || "Plan"}`,
        amount: membership.paidAmount ?? membership.originalPrice,
        date: membership.purchasedAt,
        status: membershipActive ? "Active" : "Expired",
        kind: "Membership",
      });
    }
    for (const inv of legacyInvoices) {
      if (!list.some((r) => r.id === inv.id)) {
        list.push({
          id: inv.id,
          plan: inv.plan || "Membership",
          amount: inv.amount,
          date: inv.date,
          status: inv.status || "Paid",
          kind: "Invoice",
        });
      }
    }
    return list.sort((a, b) => (toDate(b.date)?.getTime() || 0) - (toDate(a.date)?.getTime() || 0));
  }, [paidCourse, purchase, membership, membershipActive, legacyInvoices]);

  const partnerStatus = partner ? String(partner.status || "pending").toLowerCase() : null;
  const referralLink = partner?.partnerId ? partnerReferralLink(partner.partnerId) : "";
  const affiliatePending = Number(affiliate?.pendingPayout || 0);
  const hasAffiliate = Boolean(affiliate) &&
    (affiliatePending > 0 || Number(affiliate?.totalEarnings || 0) > 0 ||
     Number(affiliate?.totalReferrals || 0) > 0);

  const displayName =
    userData?.fullName || userData?.displayName || user?.displayName ||
    user?.email?.split("@")[0] || "Student";

  // ---------- actions ----------
  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      showToast("Copy ho gaya!");
      setTimeout(() => setCopied(""), 2000);
    } catch {
      showToast("Copy nahi ho paya — link select karke manually copy karein.");
    }
  };

  const downloadReceipt = (inv) => {
    const lines = [
      "Stock Scorcher — Payment Receipt",
      "--------------------------------",
      `Plan: ${inv.plan}`,
      `Type: ${inv.kind}`,
      `Amount: Rs ${Number(inv.amount || 0).toLocaleString("en-IN")}`,
      `Date: ${formatDate(inv.date)}`,
      `Payment/Invoice ID: ${inv.id}`,
      `Status: ${inv.status}`,
      `Account: ${user?.email || ""}`,
      "",
      "Educational content only, not financial advice.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-scorcher-receipt-${inv.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWithdrawRequest = async (e) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (amount < 500) return showToast("Minimum withdrawal ₹500 hai.");
    if (amount > affiliatePending) return showToast("Amount available balance se zyada hai.");
    if (!/^[\w.-]{2,}@[a-zA-Z][a-zA-Z0-9.-]{1,}$/.test(withdrawUpi.trim())) {
      return showToast("Sahi UPI ID daalein (jaise naam@okhdfcbank).");
    }
    setIsProcessing(true);
    try {
      const token = await user.getIdToken();
      await axios.post(
        `${PARTNER_API_BASE_URL}/api/affiliates/withdraw`,
        { amount, upiId: withdrawUpi.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAffiliate((prev) => prev ? { ...prev, pendingPayout: affiliatePending - amount } : prev);
      setWithdrawals((prev) => [{
        id: `local-${Date.now()}`, amount, status: "pending",
        requestedAt: new Date().toISOString(), source: "affiliate",
      }, ...prev]);
      setShowWithdrawModal(false);
      setWithdrawAmount("");
      setWithdrawUpi("");
      showToast("Withdrawal request bhej di gayi hai!");
    } catch (error) {
      showToast(error.response?.data?.error || "Request nahi bhej payi. Dobara try karein.");
    } finally {
      setIsProcessing(false);
    }
  };

  const resendVerification = async () => {
    if (!user) return;
    setSendingVerify(true);
    try {
      await sendEmailVerification(user);
      showToast("Verification email bhej diya gaya hai. Inbox check karein.");
    } catch {
      showToast("Email nahi bhej paya. Thodi der baad dobara try karein.");
    } finally {
      setSendingVerify(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-zinc-800 border-t-red-600 rounded-full animate-spin" />
        <p className="text-zinc-400 text-sm">Aapka dashboard load ho raha hai…</p>
      </div>
    );
  }

  const freeClassStatus = freeClass ? String(freeClass.status || "pending").toLowerCase() : null;

  return (
    <div className="flex h-screen max-w-full overflow-x-clip bg-black text-white overflow-hidden selection:bg-red-500/30 relative">
      <MemberSidebar open={openSidebar} setOpen={setOpenSidebar} />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto custom-scrollbar">
        <MemberTopbar toggleSidebar={() => setOpenSidebar(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
          {/* HEADER */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-zinc-800/50">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-900/20 text-red-500 text-xs font-bold rounded-full uppercase tracking-widest mb-3 border border-red-900/30">
                <Crown size={12} />
                {isAdmin ? "Admin Account"
                  : membershipActive ? `${membership?.plan || "Membership"} Active`
                  : membership ? "Membership Expired"
                  : paidCourse ? "Course Student"
                  : "Free Account"}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Namaste, {displayName}
              </h1>
              <p className="text-zinc-400 mt-2 text-sm">
                Aapki membership, course progress, partner earnings aur billing — sab ek jagah.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => navigate("/dashboard")} className="px-5 py-2.5 bg-zinc-900 text-white border border-zinc-800 rounded-xl font-bold text-sm hover:bg-zinc-800 transition-colors flex items-center gap-2">
                <GraduationCap size={16} /> Course Dashboard
              </button>
              <button onClick={() => navigate("/paper-trading")} className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20 flex items-center gap-2">
                <Wallet size={16} /> Paper Trade
              </button>
            </div>
          </div>

          {loadError && (
            <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
              <p className="text-sm text-red-300">{loadError}</p>
              <button onClick={() => setReloadKey((k) => k + 1)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold shrink-0 flex items-center gap-2">
                <RefreshCw size={14} /> Dobara Try Karo
              </button>
            </div>
          )}

          {(expiringSoon || (membership && !membershipActive)) && (
            <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-red-500 shrink-0" size={20} />
                <div>
                  <h4 className="text-sm font-bold text-red-400">
                    {membershipActive ? "Membership khatm hone wali hai!" : "Membership expire ho gayi hai"}
                  </h4>
                  <p className="text-xs text-red-400/80 mt-0.5">
                    {membershipActive
                      ? `Sirf ${daysRemaining} din baaki hain (${formatDate(membershipExpiry)} tak). Renew karne par din aage jud jayenge.`
                      : "Renew karke course aur member tools ka access wapas paayein."}
                  </p>
                </div>
              </div>
              <button onClick={() => navigate("/membership")} className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 shrink-0">
                Renew Karo
              </button>
            </div>
          )}

          {user && !user.emailVerified && (
            <div className="bg-amber-900/20 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <MailWarning className="text-amber-400 shrink-0" size={20} />
                <p className="text-sm text-amber-200">
                  Aapka email ({user.email}) abhi verify nahi hai.
                </p>
              </div>
              <button onClick={resendVerification} disabled={sendingVerify}
                className="px-4 py-2 bg-amber-500 text-black rounded-lg text-xs font-bold shrink-0 disabled:opacity-50">
                {sendingVerify ? "Bhej raha hai…" : "Verification Email Bhejo"}
              </button>
            </div>
          )}

          {/* TABS */}
          <div className="flex space-x-2 bg-zinc-900/50 p-1.5 rounded-2xl border border-zinc-800/50 w-full sm:w-fit overflow-x-auto">
            {[
              { id: "overview", label: "Overview", icon: Activity },
              { id: "partner", label: "Partner & Earnings", icon: LinkIcon },
              { id: "billing", label: "Billing & Receipts", icon: CreditCard },
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${
                  activeTab === tab.id ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                }`}>
                <tab.icon size={16} className={activeTab === tab.id ? "text-red-500" : ""} />
                {tab.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
              <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                {/* MEMBERSHIP CARD */}
                <div className="bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl" />
                  <div className="relative z-10 flex flex-col md:flex-row justify-between gap-6">
                    <div className="min-w-0">
                      <p className="text-red-500 text-sm font-bold uppercase tracking-wider mb-2">Membership</p>
                      <h2 className="text-3xl font-black text-white mb-2">
                        {membership
                          ? `${membership.plan || "Membership"} Plan${membershipActive ? "" : " (Expired)"}`
                          : "Free Account"}
                      </h2>
                      {membership ? (
                        <>
                          <p className={`text-sm font-bold mb-5 ${membershipActive ? "text-green-400" : "text-red-400"}`}>
                            {membershipActive
                              ? `● Active${daysRemaining !== null ? ` — ${daysRemaining} din baaki` : ""}`
                              : "● Expired"}
                          </p>
                          <div className="grid grid-cols-2 gap-x-12 gap-y-4">
                            <div>
                              <p className="text-zinc-500 text-xs font-medium mb-1">Shuru Hua</p>
                              <p className="text-sm font-bold text-zinc-300">{formatDate(membershipStart)}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500 text-xs font-medium mb-1">Valid Until</p>
                              <p className="text-sm font-bold text-zinc-300">{formatDate(membershipExpiry)}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500 text-xs font-medium mb-1">Paid Amount</p>
                              <p className="text-sm font-bold text-zinc-300">{formatINR(membership.paidAmount ?? membership.originalPrice)}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500 text-xs font-medium mb-1">Payment ID</p>
                              <p className="text-sm font-bold text-zinc-300 break-all">{membership.paymentId || "—"}</p>
                            </div>
                          </div>
                          {membershipActive && daysRemaining !== null && membershipStart && membershipExpiry && (
                            <div className="mt-5 max-w-md">
                              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                                <div className="h-full bg-red-600 rounded-full"
                                  style={{ width: `${Math.max(0, Math.min(100, (daysRemaining / Math.max(1, (membershipExpiry - membershipStart) / 86400000)) * 100))}%` }} />
                              </div>
                              <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
                                <Clock3 size={12} /> {daysRemaining} din bache hain
                              </p>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-zinc-400 text-sm max-w-lg">
                          Abhi aap free account par hain. Membership lene par poora course,
                          live doubt sessions aur member tools unlock ho jate hain.
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-3 justify-center min-w-0 sm:min-w-[220px]">
                      <button onClick={() => navigate("/membership")}
                        className="w-full py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 shadow-lg shadow-red-600/20">
                        {membershipActive ? "Renew / Upgrade Karo" : membership ? "Membership Renew Karo" : "Membership Lo"}
                      </button>
                      <button onClick={() => setActiveTab("billing")}
                        className="w-full py-3 bg-zinc-800 text-white rounded-xl font-bold text-sm hover:bg-zinc-700">
                        Billing History Dekho
                      </button>
                    </div>
                  </div>
                </div>

                {/* FREE USER BENEFITS */}
                {isFreeUser && (
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
                    <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                      <Sparkles className="text-red-500" size={20} /> Membership me kya milega
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-zinc-300">
                      {[
                        "21 din ka structured course (video + PDF notes)",
                        "Har module ke baad revision quiz aur progress tracking",
                        "Live doubt sessions",
                        "Certificate course complete karne par",
                        "Watchlist, paper trading aur study tools",
                        "Hindi + English me asaan bhasha me seekh",
                      ].map((item) => (
                        <p key={item} className="flex gap-2"><CheckCircle2 className="text-green-500 shrink-0" size={18} /> {item}</p>
                      ))}
                    </div>
                    <p className="text-xs text-zinc-500 mt-4">
                      Education only — koi tips, calls ya return ka daawa nahi.
                    </p>
                    <div className="flex flex-wrap gap-3 mt-5">
                      <button onClick={() => navigate("/membership")} className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700">
                        Plans Dekho
                      </button>
                      <button onClick={() => navigate("/free-classes")} className="px-5 py-2.5 bg-zinc-800 text-white rounded-xl font-bold text-sm hover:bg-zinc-700">
                        Pehle Free Classes Try Karo
                      </button>
                    </div>
                  </div>
                )}

                {/* COURSE + FREE CLASSES */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-6">
                    <h3 className="font-black text-lg mb-1 flex items-center gap-2">
                      <GraduationCap className="text-red-500" size={20} /> Mera Course
                    </h3>
                    {paidCourse ? (
                      <p className="text-sm text-zinc-400 mb-4">
                        {purchase.planName || "Stock Scorcher Course"} — {formatINR(purchase.paidAmount ?? purchase.course)} me liya, {formatDate(purchase.purchasedAt)}
                      </p>
                    ) : membershipActive ? (
                      <p className="text-sm text-zinc-400 mb-4">Membership se poora course access active hai.</p>
                    ) : pendingPurchase ? (
                      <p className="text-sm text-amber-400 mb-4">
                        Aapka payment abhi confirm nahi hua hai. Payment ho gaya ho to kuch minute ruk kar refresh karein, warna support se baat karein.
                      </p>
                    ) : (
                      <p className="text-sm text-zinc-400 mb-4">Abhi koi paid course nahi liya hai.</p>
                    )}
                    <div className="flex items-end justify-between mb-2">
                      <p className="text-3xl font-black">{progressPercent}%</p>
                      <p className="text-xs text-zinc-500">
                        {completedLessons.length} / {totalModules} lessons complete
                        {quizCount > 0 ? ` • ${quizCount} quiz diye` : ""}
                      </p>
                    </div>
                    <div className="h-2.5 bg-zinc-800 rounded-full overflow-hidden mb-5">
                      <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
                    </div>
                    <button onClick={() => navigate(entitled ? "/dashboard" : "/courses")}
                      className="w-full py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 flex items-center justify-center gap-2">
                      <PlayCircle size={18} />
                      {entitled ? (completedLessons.length ? "Seekhna Jaari Rakho" : "Seekhna Shuru Karo") : "Courses Dekho"}
                    </button>
                  </div>

                  <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-6">
                    <h3 className="font-black text-lg mb-1 flex items-center gap-2">
                      <PlayCircle className="text-red-500" size={20} /> Free Classes (Day 1–3)
                    </h3>
                    {freeClass === undefined ? (
                      <p className="text-sm text-zinc-400 mb-4">Status check ho raha hai…</p>
                    ) : freeClassStatus === "approved" ? (
                      <p className="text-sm text-green-400 mb-4">● Approved — Day 1–3 ki free classes khuli hui hain.</p>
                    ) : freeClassStatus === "pending" ? (
                      <p className="text-sm text-amber-400 mb-4">
                        ● Request pending hai ({formatDate(freeClass.requestedAt)} ko bheji thi). Approval milte hi video khul jayenge.
                      </p>
                    ) : freeClassStatus === "rejected" ? (
                      <p className="text-sm text-red-400 mb-4">● Pichli request approve nahi hui. Aap dobara request bhej sakte hain.</p>
                    ) : freeClassError ? (
                      <p className="text-sm text-zinc-400 mb-4">Status abhi load nahi ho paya. Free classes page par jaakar check karein.</p>
                    ) : (
                      <p className="text-sm text-zinc-400 mb-4">Abhi free classes ke liye request nahi bheji hai.</p>
                    )}
                    <button onClick={() => navigate("/free-classes")}
                      className="w-full py-3 bg-zinc-800 text-white rounded-xl font-bold text-sm hover:bg-zinc-700">
                      {freeClassStatus === "approved" ? "Free Classes Dekho" : "Free Classes Page Kholo"}
                    </button>
                  </div>
                </div>

                {/* STATS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button onClick={() => navigate("/watchlist")} className="text-left bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:border-zinc-700 transition-colors">
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Bookmark size={14} /> Watchlist
                    </p>
                    <h3 className="text-2xl font-black">{watchlistCount} stocks</h3>
                    <p className="text-xs text-zinc-500 mt-1">Watchlist kholo →</p>
                  </button>
                  <button onClick={() => navigate("/dashboard")} className="text-left bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:border-zinc-700 transition-colors">
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
                      <NotebookPen size={14} /> Mere Notes
                    </p>
                    <h3 className="text-2xl font-black">{notesCount} notes</h3>
                    <p className="text-xs text-zinc-500 mt-1">Course dashboard me notes dekho →</p>
                  </button>
                  <button onClick={() => navigate("/paper-trading")} className="text-left bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:border-zinc-700 transition-colors">
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Wallet size={14} /> Paper Trading (Practice)
                    </p>
                    <h3 className="text-2xl font-black">
                      {paperValue !== null ? formatINR(paperValue) : "Shuru nahi kiya"}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                      {paper ? `${paperHoldings.length} holdings • virtual paisa, asal nahi` : "Virtual paise se practice shuru karo →"}
                    </p>
                  </button>
                </div>

                {/* PROFILE + SUPPORT */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-6">
                    <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                      <BadgeCheck className="text-red-500" size={20} /> Profile
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-zinc-500">Naam:</span> <strong>{displayName}</strong></p>
                      <p><span className="text-zinc-500">Email:</span> <strong className="break-all">{user?.email}</strong>{" "}
                        {user?.emailVerified
                          ? <span className="text-green-400 text-xs font-bold">✓ Verified</span>
                          : <span className="text-amber-400 text-xs font-bold">Verify nahi hai</span>}
                      </p>
                      {userData?.phone && <p><span className="text-zinc-500">Phone:</span> <strong>{userData.phone}</strong></p>}
                      {(userData?.city || userData?.state) && (
                        <p><span className="text-zinc-500">Jagah:</span> <strong>{[userData.city, userData.state].filter(Boolean).join(", ")}</strong></p>
                      )}
                    </div>
                    <button onClick={() => navigate("/member-profile")}
                      className="mt-5 px-5 py-2.5 bg-zinc-800 text-white rounded-xl font-bold text-sm hover:bg-zinc-700">
                      Profile Edit Karo
                    </button>
                  </div>

                  <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-6">
                    <h3 className="font-black text-lg mb-2 flex items-center gap-2">
                      <LifeBuoy className="text-red-500" size={20} /> Madad Chahiye?
                    </h3>
                    <p className="text-sm text-zinc-400 mb-5">
                      Membership, payment ya course me koi dikkat ho to WhatsApp par message karein ya contact page se likhein.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <a href={WHATSAPP_SUPPORT} target="_blank" rel="noreferrer"
                        className="px-5 py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 flex items-center gap-2">
                        <MessageCircle size={16} /> WhatsApp Support
                      </a>
                      <button onClick={() => navigate("/contact")}
                        className="px-5 py-2.5 bg-zinc-800 text-white rounded-xl font-bold text-sm hover:bg-zinc-700">
                        Contact Page
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "partner" && (
              <motion.div key="partner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                {partner ? (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        { label: "Partner Status", value: partnerStatus === "approved" ? "Approved ✓" : partnerStatus === "rejected" ? "Rejected" : "Pending Approval" },
                        { label: "Total Sales", value: partner.totalSalesCount || 0 },
                        { label: "Commission Earned", value: formatINR(partner.totalEarned) },
                        { label: "Wallet Balance", value: formatINR(partner.walletBalance) },
                      ].map((s) => (
                        <div key={s.label} className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5">
                          <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">{s.label}</p>
                          <h3 className="text-xl sm:text-2xl font-black">{s.value}</h3>
                        </div>
                      ))}
                    </div>

                    <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-6 sm:p-8">
                      <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                        <LinkIcon className="text-red-500" size={20} /> Mera Referral Link
                      </h3>
                      <p className="text-zinc-400 text-sm mb-1">
                        Partner code: <strong className="text-white">{partner.partnerId || "—"}</strong>
                        {" "}• Commission rate: <strong className="text-white">{partner.commissionPercentage || 20}%</strong>
                      </p>
                      <p className="text-zinc-500 text-xs mb-5">
                        {partnerStatus === "approved"
                          ? "Is link se course kharidne par commission aapke wallet me judega."
                          : partnerStatus === "rejected"
                            ? "Aapki partner application approve nahi hui, isliye is link se commission nahi milega. Dobara apply karne ke liye support se baat karein."
                            : "Application approval ke baad ye link commission ke liye active hoga."}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                          <input type="text" readOnly value={referralLink}
                            className="w-full bg-black border border-zinc-700 rounded-xl pl-4 pr-12 py-3.5 text-sm font-medium text-zinc-300 focus:outline-none focus:border-red-500" />
                          <button onClick={() => copyText(referralLink, "ref")} aria-label="Referral link copy karo"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-zinc-400 hover:text-white bg-zinc-800 rounded-lg">
                            {copied === "ref" ? <CheckCircle2 className="text-green-500" size={18} /> : <Copy size={18} />}
                          </button>
                        </div>
                        <button onClick={() => navigate("/partner/dashboard")}
                          className="px-5 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700">
                          Partner Dashboard Kholo
                        </button>
                      </div>
                      <p className="text-xs text-zinc-500 mt-4">
                        Wallet se withdrawal Partner Dashboard se hota hai (minimum ₹500, sirf approved partners).
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-6 sm:p-8 text-center">
                    <Users className="text-red-500 mx-auto mb-3" size={32} />
                    <h3 className="text-xl font-black mb-2">Partner bankar commission kamaayein</h3>
                    <p className="text-zinc-400 text-sm max-w-lg mx-auto mb-6">
                      Abhi aap partner nahi hain. Apply karne ke baad approval milne par aapko
                      apna referral link milega — usse course kharidne par commission wallet me judega.
                    </p>
                    <button onClick={() => navigate("/partner/apply")}
                      className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700">
                      Partner Ke Liye Apply Karo
                    </button>
                  </div>
                )}

                {hasAffiliate && (
                  <div className="bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 rounded-2xl p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                      <div>
                        <p className="text-zinc-400 text-sm font-bold uppercase tracking-wider mb-2">Affiliate Earnings</p>
                        <h2 className="text-4xl font-black">{formatINR(affiliate.totalEarnings)}</h2>
                        <p className="text-xs text-zinc-500 mt-1">
                          {affiliate.totalReferrals || 0} referrals
                          {affiliate.conversionRate ? ` • ${affiliate.conversionRate} conversion` : ""}
                        </p>
                      </div>
                      <div className="bg-green-500/10 p-3 rounded-xl"><Wallet className="text-green-500" size={24} /></div>
                    </div>
                    <div className="flex items-center justify-between pt-6 border-t border-zinc-800">
                      <div>
                        <p className="text-zinc-500 text-xs font-medium mb-1">Withdraw Ke Liye Available</p>
                        <p className="text-xl font-bold text-green-400">{formatINR(affiliatePending)}</p>
                      </div>
                      <button onClick={() => setShowWithdrawModal(true)} disabled={affiliatePending < 500}
                        className="px-6 py-2.5 bg-white text-black rounded-xl font-bold text-sm hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed">
                        Withdraw Karo
                      </button>
                    </div>
                    {affiliatePending < 500 && (
                      <p className="text-xs text-zinc-500 mt-3">Minimum withdrawal ₹500 hai — balance usse kam hai.</p>
                    )}
                  </div>
                )}

                <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl overflow-hidden">
                  <div className="p-6 border-b border-zinc-800/50">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <History className="text-red-500" size={20} /> Withdrawal History
                    </h3>
                  </div>
                  <div className="divide-y divide-zinc-800/50">
                    {withdrawals.map((w) => (
                      <div key={w.id} className="p-4 sm:p-6 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-bold">{formatINR(w.amount)}</p>
                          <p className="text-xs text-zinc-500 mt-1">
                            {formatDate(w.requestedAt)} • {w.source === "affiliate" ? "Affiliate" : "Partner"} withdrawal
                          </p>
                        </div>
                        <span className={`text-xs font-black uppercase px-3 py-1 rounded-full ${
                          w.status === "paid" ? "bg-green-500/15 text-green-400"
                          : w.status === "rejected" ? "bg-red-500/15 text-red-400"
                          : "bg-amber-500/15 text-amber-400"}`}>
                          {w.status === "paid" ? "Paid" : w.status === "rejected" ? "Rejected (Refund)" : "Pending"}
                        </span>
                      </div>
                    ))}
                    {withdrawals.length === 0 && (
                      <p className="p-8 text-center text-zinc-500 text-sm">
                        Abhi tak koi withdrawal request nahi hai.
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "billing" && (
              <motion.div key="billing" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-zinc-800/50 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <ReceiptText className="text-red-500" size={20} /> Meri Receipts
                  </h3>
                  {receipts.length > 0 && (
                    <p className="text-sm text-zinc-400">
                      Kul paid: <strong className="text-white">
                        {formatINR(receipts.reduce((s, r) => s + Number(r.amount || 0), 0))}
                      </strong>
                    </p>
                  )}
                </div>
                <div className="divide-y divide-zinc-800/50">
                  {receipts.map((inv) => (
                    <div key={`${inv.kind}-${inv.id}`} className="p-4 sm:p-6 flex items-center justify-between gap-4 hover:bg-zinc-800/30 transition-colors">
                      <div className="min-w-0">
                        <p className="font-bold mb-1">{inv.plan}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-500">
                          <span>{formatDate(inv.date)}</span>
                          <span className="break-all">{inv.id}</span>
                          <span className={inv.status === "Active" || inv.status === "Paid" ? "text-green-400" : "text-red-400"}>
                            {inv.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="font-bold">{formatINR(inv.amount)}</span>
                        <button onClick={() => downloadReceipt(inv)} title="Receipt download karo"
                          className="text-zinc-400 hover:text-white p-2 bg-zinc-900 rounded-lg">
                          <Download size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {receipts.length === 0 && (
                    <div className="p-8 text-center">
                      <p className="text-zinc-500 text-sm mb-4">
                        Abhi koi payment receipt nahi hai. Course ya membership lene ke baad receipt yahan dikhegi.
                      </p>
                      <button onClick={() => navigate("/courses")}
                        className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700">
                        Courses Dekho
                      </button>
                    </div>
                  )}
                </div>
                <p className="p-4 text-xs text-zinc-600 border-t border-zinc-800/50">
                  Receipt me payment ID ke saath plan aur amount hota hai. Koi galti dikhe to WhatsApp support par payment ID bhej dein.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* AFFILIATE WITHDRAWAL MODAL */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
              <button onClick={() => setShowWithdrawModal(false)} aria-label="Band karo"
                className="absolute top-4 right-4 text-zinc-500 hover:text-white"><X size={20} /></button>
              <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Wallet className="text-green-500" size={24} /> Withdraw Karo
              </h3>
              <p className="text-zinc-400 text-sm mb-6">
                Available balance: <strong className="text-white">{formatINR(affiliatePending)}</strong>
              </p>
              <form onSubmit={handleWithdrawRequest} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Amount (₹)</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input type="number" required min="500" max={affiliatePending}
                      value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="jaise 5000"
                      className="w-full bg-black border border-zinc-800 rounded-xl pl-12 pr-4 py-3 font-bold text-white focus:outline-none focus:border-red-600" />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-2">
                    Minimum ₹500. Request approve hone par payout UPI par bheja jayega.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">UPI ID</label>
                  <input type="text" required value={withdrawUpi}
                    onChange={(e) => setWithdrawUpi(e.target.value)}
                    placeholder="jaise naam@okhdfcbank"
                    className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 font-bold text-white focus:outline-none focus:border-red-600" />
                </div>
                <button type="submit"
                  disabled={isProcessing || !withdrawAmount || !withdrawUpi.trim() || Number(withdrawAmount) > affiliatePending}
                  className="w-full py-3.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 disabled:opacity-50 flex justify-center items-center gap-2">
                  {isProcessing
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Bhej raha hai…</>
                    : "Withdrawal Request Bhejo"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toastMessage && (
          <motion.div initial={{ opacity: 0, y: 50, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[100] flex items-center gap-3 bg-white text-black px-4 py-3 rounded-xl shadow-2xl max-w-sm">
            <div className="bg-green-500/20 text-green-600 p-1 rounded-full shrink-0">
              <CheckCircle2 size={16} strokeWidth={3} />
            </div>
            <p className="text-sm font-bold">{toastMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
