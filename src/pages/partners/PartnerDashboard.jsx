import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import axios from "axios";
import { PARTNER_API_BASE_URL, partnerReferralLink } from "../../utils/partner";

export default function PartnerDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMsg, setWithdrawMsg] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalsError, setWithdrawalsError] = useState("");

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/login", { replace: true });
        return;
      }
      try {
        const token = await user.getIdToken();
        const res = await axios.get(
          `${PARTNER_API_BASE_URL}/api/partners/status/${user.uid}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data?.exists) {
          setPartner(res.data.data);
          try {
            const wRes = await axios.get(
              `${PARTNER_API_BASE_URL}/api/partners/withdrawals`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            setWithdrawals(Array.isArray(wRes.data) ? wRes.data : []);
          } catch {
            setWithdrawalsError("Withdrawal history load nahi ho payi. Page refresh karein.");
          }
        } else {
          setPartner(null);
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setPartner(null);
        } else {
          setError(
            "Partner data load nahi ho paya. Internet/backend check karke page refresh karein."
          );
        }
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-amber-400 flex flex-col justify-center items-center font-bold space-y-4 pt-24">
        <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="uppercase text-xs tracking-widest">Loading Partner Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 pt-28">
        <div className="max-w-md w-full bg-zinc-950 border border-red-500/30 rounded-[2rem] p-8 text-center space-y-4">
          <p className="text-red-400 font-bold text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-amber-400 text-black font-black uppercase tracking-wider px-6 py-3 rounded-xl cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 pt-28">
        <div className="max-w-md w-full bg-zinc-950 border border-amber-500/30 rounded-[2rem] p-8 text-center space-y-4">
          <h1 className="text-2xl font-black">Not a Partner Yet</h1>
          <p className="text-zinc-400 text-sm">
            Aapne abhi Growth Partner ke liye apply nahi kiya hai. Apply karein,
            approval ke baad aapka referral link yahan dikhega.
          </p>
          <button
            onClick={() => navigate("/partner/apply")}
            className="w-full bg-amber-400 hover:bg-amber-300 text-black font-black uppercase tracking-wider py-4 rounded-2xl cursor-pointer"
          >
            Apply for Partnership
          </button>
        </div>
      </div>
    );
  }

  const referralLink = partner.partnerId
    ? partnerReferralLink(partner.partnerId)
    : "";
  const isApproved = partner.status === "approved";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    setWithdrawMsg("");
    if (!amount || amount <= 0) {
      setWithdrawMsg("Sahi amount daalein.");
      return;
    }
    if (amount < 500) {
      setWithdrawMsg("Minimum withdrawal amount ₹500 hai.");
      return;
    }
    if (amount > (partner.walletBalance || 0)) {
      setWithdrawMsg("Amount wallet balance se zyada hai.");
      return;
    }
    setWithdrawing(true);
    try {
      const user = getAuth().currentUser;
      const token = await user.getIdToken();
      await axios.post(
        `${PARTNER_API_BASE_URL}/api/partners/withdraw`,
        { amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPartner((p) => ({ ...p, walletBalance: (p.walletBalance || 0) - amount }));
      setWithdrawals((prev) => [
        {
          id: `local-${Date.now()}`,
          amount,
          status: "pending",
          requestedAt: new Date().toISOString(),
          payoutDetails: partner.payoutDetails,
        },
        ...prev,
      ]);
      setWithdrawAmount("");
      setWithdrawMsg("Withdrawal request bhej di gayi hai. Status: pending.");
    } catch (err) {
      setWithdrawMsg(
        err.response?.data?.error || "Withdrawal request fail ho gayi. Dobara try karein."
      );
    } finally {
      setWithdrawing(false);
    }
  };

  const stats = [
    { label: "Total Sales", value: partner.totalSalesCount || 0 },
    { label: "Commission Earned", value: `₹${(partner.totalEarned || 0).toLocaleString()}` },
    { label: "Wallet Balance", value: `₹${(partner.walletBalance || 0).toLocaleString()}` },
    { label: "Commission Rate", value: `${partner.commissionPercentage || 30}%` },
  ];

  return (
    <div className="min-h-screen bg-black text-white p-6 lg:p-12 pt-28 lg:pt-32">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-block px-3 py-1 bg-amber-400/10 border border-amber-400/30 text-amber-400 rounded-full text-xs font-black tracking-widest uppercase">
            Growth Partner Dashboard
          </span>
          <h1 className="text-3xl font-black">
            {partner.personalInfo?.name || "Partner"}
          </h1>
          <p className="text-zinc-400 text-sm font-mono">{partner.partnerId}</p>
          <span
            className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
              isApproved
                ? "bg-green-500/10 text-green-400 border-green-500/30"
                : partner.status === "rejected"
                  ? "bg-red-500/10 text-red-400 border-red-500/30"
                  : "bg-orange-500/10 text-orange-400 border-orange-500/30"
            }`}
          >
            Status: {partner.status || "pending"}
          </span>
        </div>

        {!isApproved && (
          <div className="bg-orange-500/10 border border-orange-500/30 text-orange-300 rounded-2xl p-5 text-sm font-bold text-center">
            {partner.status === "rejected"
              ? "Aapki application approve nahi hui. Zyada jankari ke liye support se sampark karein."
              : "Aapki application approval ke liye pending hai. Approve hote hi aapka referral link commission ke liye active ho jayega."}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-zinc-950 border border-white/10 rounded-2xl p-5 text-center"
            >
              <div className="text-2xl font-black text-amber-400">{s.value}</div>
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-1">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-zinc-950 border border-amber-500/30 rounded-[2rem] p-6 sm:p-8 space-y-4">
          <h2 className="font-black uppercase tracking-wider text-sm">Your Referral Link</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              readOnly
              value={referralLink}
              className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-3 text-sm font-mono text-zinc-300 outline-none"
            />
            <button
              onClick={copyLink}
              className="bg-amber-400 hover:bg-amber-300 text-black font-black uppercase tracking-wider px-6 py-3 rounded-xl cursor-pointer"
            >
              {copied ? "Copied!" : "Copy Link"}
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Is link se jo student course/membership kharidega, us par aapko{" "}
            {partner.commissionPercentage || 30}% commission milega (sirf approved
            partners ke liye). Educational content share karein — koi return ya
            profit ka vaada na karein.
          </p>
        </div>

        {isApproved && (
          <div className="bg-zinc-950 border border-white/10 rounded-[2rem] p-6 sm:p-8 space-y-4">
            <h2 className="font-black uppercase tracking-wider text-sm">
              Withdraw Commission
            </h2>
            <p className="text-xs text-zinc-500">
              Minimum withdrawal ₹500 hai. Request ke baad admin approve karke
              payout bhejega; reject hone par amount wallet me wapas aa jayega.
            </p>
            <p className="text-xs text-zinc-500">
              Payout UPI par bheja jayega:{" "}
              <span className="font-mono text-zinc-300">
                {partner.payoutDetails?.upiId || "—"}
              </span>
            </p>
            <form onSubmit={handleWithdraw} className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                min="500"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={withdrawing}
                className="bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-500 text-black font-black uppercase tracking-wider px-6 py-3 rounded-xl cursor-pointer"
              >
                {withdrawing ? "Sending..." : "Request Withdrawal"}
              </button>
            </form>
            {withdrawMsg && (
              <p className="text-xs font-bold text-zinc-300">{withdrawMsg}</p>
            )}
          </div>
        )}

        {isApproved && (
          <div className="bg-zinc-950 border border-white/10 rounded-[2rem] p-6 sm:p-8 space-y-4">
            <h2 className="font-black uppercase tracking-wider text-sm">
              Withdrawal History
            </h2>
            {withdrawalsError && (
              <p className="text-xs font-bold text-red-400">{withdrawalsError}</p>
            )}
            {withdrawals.length === 0 && !withdrawalsError ? (
              <p className="text-xs text-zinc-500">
                Abhi tak koi withdrawal request nahi hai. Wallet me ₹500 ya
                zyada hote hi upar se request bhej sakte hain.
              </p>
            ) : (
              <div className="space-y-3">
                {withdrawals.map((w) => {
                  const status = String(w.status || "pending").toLowerCase();
                  const date = w.requestedAt
                    ? new Date(w.requestedAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-3 bg-black border border-white/10 rounded-2xl px-4 py-3"
                    >
                      <div>
                        <div className="font-black text-amber-400">
                          ₹{(Number(w.amount) || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                          {date}
                          {w.payoutDetails?.upiId ? ` • ${w.payoutDetails.upiId}` : ""}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                          status === "paid"
                            ? "bg-green-500/10 text-green-400 border-green-500/30"
                            : status === "rejected"
                              ? "bg-red-500/10 text-red-400 border-red-500/30"
                              : "bg-orange-500/10 text-orange-400 border-orange-500/30"
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
