import React, { useState } from "react";
import { getStoredReferralCode, PARTNER_API_BASE_URL } from "../utils/partner";
import axios from "axios";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  FaCheckCircle, 
  FaStar, 
  FaBolt,
  FaCrown,
  FaTag
} from "react-icons/fa";
import { auth, db } from "../firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { validateCoupon } from "../utils/payments";



const customEase = [0.22, 1, 0.36, 1];
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: customEase } }
};
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

const plansList = [
  {
    id: "basic",
    name: "Trading PDF & Cheat Sheets",
    price: 999,
    priceText: "₹999",
    badge: "Digital Asset",
    description: "Get instant digital access to professional price action cheat sheets, chart patterns, and trading strategy guides.",
    thumbnail: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=600",
    theme: "text-white border-white/20 bg-[#050505] shadow-[0_0_40px_rgba(255,255,255,0.05)] hover:border-white/40",
    buttonClass: "bg-white text-black hover:bg-neutral-200",
    features: [
      "Instant PDF Download Access",
      "Chart Setup Study Guides",
      "Risk Management Templates",
      "Lifetime Updates Included"
    ],
    isAvailable: true // ✅ Ab yeh active ho gaya hai PDF sell karne ke liye
  },
  {
    id: "premium",
    name: "Stock Scorcher Masterclass",
    price: 6999,
    priceText: "₹6999",
    badge: "Most Popular",
    description: "Complete structured curriculum: charts, swing setups aur disciplined execution — education only, koi return promise nahi.",
    thumbnail: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=600",
    theme: "text-white border-[#EAB308]/40 bg-[#050505] shadow-[0_0_50px_rgba(234,179,8,0.12)] hover:border-[#EAB308]/70",
    buttonClass: "bg-[#EAB308] text-black hover:bg-white",
    features: [
      "Complete Recorded Masterclass",
      "Proprietary PDF Study Notes",
      "Lifetime Terminal Access",
      "Free Future Module Updates"
    ],
    isAvailable: true
  },
  {
    id: "pro-mentorship",
    name: "Pro Mentorship & Execution",
    price: 9999,
    priceText: "₹9999",
    badge: "Elite Access",
    description: "Direct strategic mentorship, live session insights, and professional portfolio audits with Aman Lohar.",
    thumbnail: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&q=80&w=600",
    theme: "text-white border-green-500/40 bg-[#050505] shadow-[0_0_50px_rgba(34,197,94,0.12)] hover:border-green-500/70",
    buttonClass: "bg-green-500 text-black hover:bg-white",
    features: [
      "Everything Included in Premium",
      "Live Mentorship & Q&A Calls",
      "Personalized Portfolio Review",
      "Priority Pro Support Channel"
    ],
    isAvailable: true
  }
];

export default function Courses() {
  const navigate = useNavigate();
  const [loadingPlanId, setLoadingPlanId] = useState(null);
  const [openPhase, setOpenPhase] = useState(0);

  const [couponInputs, setCouponInputs] = useState({});
  const [appliedCoupons, setAppliedCoupons] = useState({});
  const [couponMessages, setCouponMessages] = useState({});

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleApplyCoupon = async (plan) => {
    const code = (couponInputs[plan.id] || "").trim().toUpperCase();
    if (!code) {
      setCouponMessages({ ...couponMessages, [plan.id]: { text: "Please enter a coupon code", type: "error" } });
      return;
    }

    try {
      const couponsRef = collection(db, "coupons");
      const q = query(couponsRef, where("code", "==", code));
      const querySnapshot = await getDocs(q);

      let couponData = null;
      let couponId = null;

      if (!querySnapshot.empty) {
        couponData = querySnapshot.docs[0].data();
        couponId = querySnapshot.docs[0].id;
      } else {
        const docRef = doc(db, "coupons", code);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          couponData = docSnap.data();
          couponId = docSnap.id;
        }
      }

      if (!couponData) {
        setCouponMessages({ ...couponMessages, [plan.id]: { text: "Invalid coupon code", type: "error" } });
        return;
      }

      const couponError = validateCoupon(couponData, plan.price);
      if (couponError) {
        setCouponMessages({ ...couponMessages, [plan.id]: { text: couponError, type: "error" } });
        return;
      }

      const discountType = couponData.type || (couponData.discountAmount || couponData.amount ? "flat" : "percentage");
      const discountPercent = couponData.discountPercent || couponData.discount || couponData.percentage || 0;
      const discountAmount = couponData.discountAmount || couponData.amount || couponData.discount || 0;

      setAppliedCoupons({ ...appliedCoupons, [plan.id]: { code, couponId, discountType, discountPercent, discountAmount } });
      setCouponMessages({ ...couponMessages, [plan.id]: { text: `Coupon applied successfully!`, type: "success" } });
    } catch (err) {
      console.error("Error applying coupon:", err);
      setCouponMessages({ ...couponMessages, [plan.id]: { text: "Error verifying coupon", type: "error" } });
    }
  };

  const getFinalPrice = (plan) => {
    let price = plan.price;
    const applied = appliedCoupons[plan.id];
    if (applied) {
      if (applied.discountType === "flat") {
        price = price - applied.discountAmount;
      } else if (applied.discountPercent) {
        price = price - (price * applied.discountPercent) / 100;
      } else if (applied.discountAmount) {
        price = price - applied.discountAmount;
      }
    }
    return Math.max(0, Math.round(price));
  };

  const handleBuyNow = async (plan) => {
    if (!plan.isAvailable) {
      alert("This plan is coming soon!");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      alert("Please login first to purchase.");
      navigate("/login");
      return;
    }

    setLoadingPlanId(plan.id);

    const res = await loadRazorpayScript();
    if (!res) {
      alert("Razorpay SDK failed to load. Check your internet connection.");
      setLoadingPlanId(null);
      return;
    }

    try {
    const finalAmount = getFinalPrice(plan);

    console.log("Amount:", finalAmount);
    const token = await user.getIdToken();
    const authHeaders = { headers: { Authorization: `Bearer ${token}` } };
    const { data } = await axios.post(
  `${PARTNER_API_BASE_URL}/create-order`,
  {
    purchaseType: "course",
    planId: plan.id,
    couponCode: appliedCoupons[plan.id]?.code || null,
    amount: finalAmount,
    partnerId: getStoredReferralCode(),
  },
  authHeaders
);

    const options = {
      key: "rzp_live_TB6ROKtV9GwMGv",
      amount: data.amount,
currency: data.currency,
order_id: data.id,
      
      name: "Stock Scorcher",
      description: `${plan.name} ${appliedCoupons[plan.id] ? `(Coupon: ${appliedCoupons[plan.id].code})` : ""}`,
      image: "/founder.png",
      
handler: async function (response) {
  try {
    // Backend verifies Razorpay signature and writes purchases/memberships
    // entitlement itself (Firestore rules deny client paid/active writes).
    const verify = await axios.post(
      `${PARTNER_API_BASE_URL}/verify-payment`,
      {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
        purchaseType: "course",
        planId: plan.id,
        couponCode: appliedCoupons[plan.id]?.code || null,
        amount: data.finalAmount ?? finalAmount,
        partnerId: getStoredReferralCode(),
      },
      authHeaders
    );

    if (!verify.data.success) {
      alert("Payment Verification Failed");
      return;
    }

    alert("🎉 Payment Successful");

    navigate("/payment-success");
  } catch (err) {
    console.log(err);
    alert("Payment Verification Failed");
  }
},
         
      prefill: {
        name: user.displayName || "Trader",
        email: user.email || "",
      },
      theme: {
        color: plan.id === "premium" ? "#EAB308" : plan.id === "pro-mentorship" ? "#22c55e" : "#ffffff",
      },
    };

    const paymentModal = new window.Razorpay(options);
    paymentModal.open();
    setLoadingPlanId(null);
    } catch (err) {
  console.log(err.response?.data);
  console.log(err);
  alert("Payment Error");
  setLoadingPlanId(null);
}
  };

  return (
    <>
      <Helmet>
        <title>Stock Market & Price Action Courses India | Stock Scorcher</title>
        <meta name="description" content="Structured stock market education by Aman Lohar: price action, chart patterns, risk management, PDF notes and live doubt sessions. Education only, no tips or return promises." />
        <link rel="canonical" href="https://stockscorcher.com/courses" />
      </Helmet>

      <div className="min-h-screen bg-black text-[#ededed] font-sans selection:bg-[#EAB308] selection:text-black flex flex-col antialiased">
        

        <div 
          className="fixed inset-0 z-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at center, #ffffff 1px, transparent 1px)`,
            backgroundSize: "28px 28px"
          }}
        />

        <main className="flex-grow relative z-10 pt-36 pb-28 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          
          <section className="text-center pb-20 relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[350px] bg-[radial-gradient(ellipse_at_top,rgba(234,179,8,0.12),transparent_70%)] pointer-events-none blur-2xl" />
            
            <motion.div 
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="relative z-10 flex flex-col items-center"
            >
              <motion.div variants={fadeUp} className="mb-6 flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2 backdrop-blur-xl shadow-lg">
                <FaStar className="text-[#EAB308] w-3.5 h-3.5 animate-pulse" />
                <span className="text-xs font-bold tracking-[0.25em] text-neutral-300 uppercase">
                  Stock Scorcher Academy
                </span>
              </motion.div>

              <motion.h1 variants={fadeUp} className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white mb-6 leading-none">
                Master the Markets with <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#EAB308] to-amber-600">Precision.</span>
              </motion.h1>

              <motion.p variants={fadeUp} className="text-base sm:text-xl text-neutral-400 max-w-2xl leading-relaxed font-light">
                Choose your structured learning path, PDF notes aur structured learning frameworks ke saath seekho.
              </motion.p>
            </motion.div>
          </section>

          <section className="pb-14 -mt-6">
            <div className="max-w-4xl mx-auto rounded-[1.75rem] border border-yellow-500/20 bg-gradient-to-r from-[#121005] via-[#0a0a0a] to-[#050505] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-widest text-yellow-400">
                  Sure nahi ho? Pehle free dekho
                </p>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Day 1–3 Free Classes
                </h2>
                <p className="text-zinc-400 text-sm font-medium leading-relaxed">
                  Login karke email se request bhejo — approval ke baad market
                  basics, charts aur risk rules ki free video classes dekho.
                </p>
              </div>
              <Link
                to="/free-classes"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 px-7 py-4 text-xs sm:text-sm font-black text-black uppercase tracking-widest transition-all active:scale-95 shrink-0"
              >
                Free Classes Request Karo
              </Link>
            </div>
          </section>

          <section className="pb-16">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={staggerContainer}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch"
            >
              {plansList.map((plan) => {
                const finalPrice = getFinalPrice(plan);
                const applied = appliedCoupons[plan.id];
                const msg = couponMessages[plan.id];

                return (
                  <motion.div 
                    key={plan.id} 
                    variants={fadeUp} 
                    className={`relative flex flex-col rounded-[2.5rem] overflow-hidden border ${plan.theme} transition-all duration-500 justify-between group`}
                  >
                    <div className="relative h-52 w-full overflow-hidden border-b border-white/10">
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/50 to-transparent z-10" />
                      <img 
                        src={plan.thumbnail} 
                        alt={plan.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-80"
                      />
                      <div className="absolute top-4 right-4 z-20">
                        <span className={`text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full border backdrop-blur-md ${
                          plan.id === "premium" 
                            ? 'bg-[#EAB308]/20 text-[#EAB308] border-[#EAB308]/40 shadow-[0_0_20px_rgba(234,179,8,0.3)]' 
                            : plan.id === "pro-mentorship" 
                            ? 'bg-green-500/20 text-green-400 border-green-500/40 shadow-[0_0_20px_rgba(34,197,94,0.3)]' 
                            : 'bg-white/20 text-white border-white/40 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                        }`}>
                          {plan.badge}
                        </span>
                      </div>
                    </div>

                    <div className="p-8 sm:p-10 flex-grow flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-lg">
                            <FaCrown className={
                              plan.id === "premium" ? "text-[#EAB308]" : 
                              plan.id === "pro-mentorship" ? "text-green-500" : "text-white"
                            } />
                          </div>
                          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                            {plan.name}
                          </h3>
                        </div>

                        <p className="text-sm text-neutral-400 mb-8 font-light leading-relaxed min-h-[48px]">
                          {plan.description}
                        </p>

                        <div className="flex items-baseline gap-3 mb-8 pb-6 border-b border-white/10">
                          {applied ? (
                            <div className="flex items-baseline gap-3">
                              <span className={`text-4xl sm:text-5xl font-black tracking-tight ${plan.id === "premium" ? "text-[#EAB308]" : plan.id === "pro-mentorship" ? "text-green-500" : "text-white"}`}>
                                ₹{finalPrice.toLocaleString()}
                              </span>
                              <span className="text-base text-neutral-500 line-through">₹{plan.price.toLocaleString()}</span>
                            </div>
                          ) : (
                            <span className={`text-4xl sm:text-5xl font-black tracking-tight ${
                              plan.id === "premium" ? "text-[#EAB308]" : 
                              plan.id === "pro-mentorship" ? "text-green-500" : "text-white"
                            }`}>
                              {plan.priceText}
                            </span>
                          )}
                          <span className="text-xs text-neutral-500 uppercase tracking-widest font-bold">One-Time</span>
                        </div>

                        <ul className="space-y-4 mb-8">
                          {plan.features.map((feature, i) => (
                            <li key={i} className="flex items-start gap-3.5 text-sm text-neutral-300">
                              <FaCheckCircle className={`mt-0.5 shrink-0 ${
                                plan.id === "premium" ? "text-[#EAB308]" : 
                                plan.id === "pro-mentorship" ? "text-green-500" : "text-white"
                              }`} />
                              <span className="leading-snug">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-6 border-t border-white/5">
                        <div className="mb-6">
                          <div className="flex gap-2">
                            <div className="relative flex-grow">
                              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-neutral-500 text-xs pointer-events-none">
                                <FaTag />
                              </span>
                              <input 
                                type="text"
                                placeholder="Enter Coupon Code"
                                disabled={applied}
                                value={couponInputs[plan.id] || ""}
                                onChange={(e) => setCouponInputs({ ...couponInputs, [plan.id]: e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-xl pl-9 pr-3.5 py-3 text-xs text-white uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal outline-none focus:border-[#EAB308] transition-colors"
                              />
                            </div>
                            {applied ? (
                              <button 
                                onClick={() => {
                                  setAppliedCoupons({ ...appliedCoupons, [plan.id]: null });
                                  setCouponMessages({ ...couponMessages, [plan.id]: null });
                                  setCouponInputs({ ...couponInputs, [plan.id]: "" });
                                }}
                                className="px-4 py-3 bg-red-500/10 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold hover:bg-red-500/20 transition-colors"
                              >
                                Remove
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleApplyCoupon(plan)}
                                className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors"
                              >
                                Apply
                              </button>
                            )}
                          </div>
                          {msg && (
                            <p className={`text-[11px] mt-2 font-semibold ${msg.type === "error" ? "text-red-400" : "text-green-400"}`}>
                              {msg.text}
                            </p>
                          )}
                        </div>

                        <button 
                          onClick={() => handleBuyNow(plan)}
                          disabled={loadingPlanId === plan.id}
                          className={`w-full py-4 rounded-xl font-extrabold text-sm sm:text-base transition-all duration-300 flex items-center justify-center gap-2.5 ${plan.buttonClass} disabled:opacity-50 cursor-pointer shadow-lg`}
                        >
                          <FaBolt /> 
                          {loadingPlanId === plan.id ? "Processing Securely..." : `Pay ₹${finalPrice.toLocaleString()}`}
                        </button>
                      </div>
                    </div>

                  </motion.div>
                );
              })}
            </motion.div>
          </section>


          {/* 21-day curriculum overview (static syllabus, no paid links) */}
          <section className="pb-16 max-w-4xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white text-center">
              21-Day Course me <span className="text-[#EAB308]">kya-kya hai?</span>
            </h2>
            <p className="mt-3 text-center text-sm sm:text-base text-neutral-400 font-light">
              Structured modules, step-by-step. Day 1–3 pehle free classes me dekh sakte ho.
            </p>
            <div className="mt-10 space-y-3">
              {[
                { phase: "Phase 1 — Basics (Day 1–3, Free)", topics: ["Stock market basics aur market kaise kaam karta hai", "Charts aur candlesticks padhna", "Support, resistance aur risk ke basic rules"] },
                { phase: "Phase 2 — Chart Skills", topics: ["Price action aur market structure", "Chart patterns aur trend samajhna", "Broker terminal ka practical use"] },
                { phase: "Phase 3 — Risk & Discipline", topics: ["Risk management aur stop-loss planning", "Position sizing — kitni quantity leni hai", "Trading journal aur galtiyon se seekhna"] },
                { phase: "Phase 4 — Analysis Practice", topics: ["Fundamental analysis ke basics (AI tools ke saath)", "Swing trading framework aur checklist", "Live doubt sessions me sawal-jawab"] },
              ].map((item, i) => (
                <div key={item.phase} className="rounded-2xl border border-white/10 bg-[#050505] overflow-hidden">
                  <button
                    onClick={() => setOpenPhase(openPhase === i ? null : i)}
                    aria-expanded={openPhase === i}
                    className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer"
                  >
                    <span className="font-extrabold text-white text-sm sm:text-base">{item.phase}</span>
                    <span className="text-[#EAB308] font-black text-lg leading-none">{openPhase === i ? "−" : "+"}</span>
                  </button>
                  {openPhase === i && (
                    <ul className="px-5 sm:px-6 pb-6 space-y-2.5 border-t border-white/5 pt-4">
                      {item.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-3 text-sm text-neutral-300">
                          <FaCheckCircle className="mt-0.5 shrink-0 text-[#EAB308]" />
                          <span>{topic}</span>
                        </li>
                      ))}
                      {i === 0 && (
                        <li className="pt-2">
                          <Link to="/free-classes" className="text-sm font-bold text-[#EAB308] hover:underline">
                            Day 1–3 free classes ke liye request karo →
                          </Link>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="mt-16 max-w-5xl mx-auto">
            <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 text-xs text-zinc-400 leading-relaxed text-left">
              <strong className="text-zinc-200">Educational Disclaimer:</strong>{" "}
              All Stock Scorcher courses, PDF notes, and mentorship sessions are strictly for educational and technical skill-building purposes. We are{" "}
              <strong className="text-zinc-200">not SEBI-registered investment advisors</strong>{" "}
              and do not provide buy/sell calls or assured profits.
            </div>
          </section>
        </main>

        
      </div>
    </>
  );
}