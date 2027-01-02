require("dotenv").config();

const { getApps, initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

const firebaseApp = getApps().length === 0 ? initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  }),
}) : getApps()[0];

const firestore = getFirestore(firebaseApp);
const firebaseAuth = getAuth(firebaseApp);

console.log("🔥 THIS IS MY SERVER FILE");

const express = require("express");
const cors = require("cors");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const { Resend } = require("resend");

const app = express();
const resend = new Resend(process.env.RESEND_API_KEY);

const corsOptions = {
  origin: ["https://stock-scorcher-eight.vercel.app", "https://stockscorcher.com", "https://www.stockscorcher.com"],
  methods: ["GET", "POST", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.disable("x-powered-by");
app.set("trust proxy", 1); // Render proxy ke peeche asli client IP ke liye
app.use(express.json({ limit: "100kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Halka in-memory rate limit (bina nayi dependency ke). Ek hi instance
// par chalta hai; zyada scale par Redis/Upstash wala limiter lagega.
const rateBuckets = new Map();
function rateLimit({ windowMs, max }) {
  return (req, res, next) => {
    const key = `${req.path}:${req.ip || "unknown"}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({ success: false, error: "Bahut zyada request ho gayi. Thodi der baad try karein." });
    }
    return next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now > bucket.resetAt) rateBuckets.delete(key);
  }
}, 10 * 60 * 1000).unref();
const paymentLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60 });
const strictLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const publicLimiter = rateLimit({ windowMs: 60 * 1000, max: 120 });

app.get("/test", (req, res) => { res.send("Backend Working"); });

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function sendPaymentEmail(email, amount, paymentId) {
  try {
    await resend.emails.send({
      from: "Stock Scorcher <onboarding@resend.dev>",
      to: email,
      subject: "Payment Successful - Stock Scorcher",
      html: `<div style="font-family:Arial;padding:30px">
      <h2>🎉 Payment Successful</h2><p>Thank you for purchasing Stock Scorcher.</p>
      <table cellpadding="10" style="border-collapse:collapse" border="1">
      <tr><td><b>Paid Amount</b></td><td>₹${amount}</td></tr>
      <tr><td><b>Payment ID</b></td><td>${paymentId}</td></tr></table>
      <br><a href="https://stockscorcher.com/dashboard" style="background:#FFD700;color:black;padding:12px 20px;text-decoration:none;border-radius:8px;font-weight:bold;">Go To Dashboard</a></div>`,
    });
  } catch (err) { console.log(err); }
}

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: No token provided" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    return res.status(403).json({ error: "Unauthorized: Invalid token" });
  }
};

// ---------- Checkout plans (server-side price authority) ----------
// Prices mirror the frontend plan cards. The client sends only
// purchaseType + planId + optional couponCode; the amount is computed
// here so a tampered client cannot buy a plan for ₹1. Entitlement
// (purchases/memberships) is written here via Admin SDK after Razorpay
// verification — Firestore rules deny client paid/active writes.
const COURSE_PLANS = {
  "basic": { planName: "Trading PDF & Cheat Sheets", price: 999 },
  "premium": { planName: "Stock Scorcher Masterclass", price: 6999 },
  "pro-mentorship": {
    planName: "Pro Mentorship & Execution",
    price: 9999,
    membershipPlan: "1 Year VIP Membership",
    membershipMonths: 12,
  },
};
const DIGITAL_PRODUCTS = {
  // Ebook + journal ek hi bundle me minimum charge par.
  // NOTE: ye purchases/{uid} me NAHI likha jata — warna ₹99 wala
  // buyer course modules ke liye entitled ho jata. Alag collection
  // digitalPurchases/{uid} use hoti hai.
  "ebook-journal-bundle": {
    planName: "Beginner Notes Ebook + Trading Journal",
    price: 99,
  },
};
const MEMBERSHIP_PLANS = {
  "monthly": { planName: "Monthly", price: 999, membershipMonths: 1 },
  "yearly": { planName: "Yearly", price: 9999, membershipMonths: 12 },
  // Frontend plan titles, accepted as aliases.
  "Monthly": { planName: "Monthly", price: 999, membershipMonths: 1 },
  "Yearly": { planName: "Yearly", price: 9999, membershipMonths: 12 },
};

function resolvePlan(purchaseType, planId) {
  if (purchaseType === "course" && COURSE_PLANS[planId]) {
    return { purchaseType, planId, ...COURSE_PLANS[planId] };
  }
  if (purchaseType === "digital" && DIGITAL_PRODUCTS[planId]) {
    return { purchaseType, planId, ...DIGITAL_PRODUCTS[planId] };
  }
  if (purchaseType === "membership" && MEMBERSHIP_PLANS[planId]) {
    const plan = MEMBERSHIP_PLANS[planId];
    return {
      purchaseType,
      planId: plan.planName.toLowerCase(),
      planName: plan.planName,
      price: plan.price,
      membershipPlan: plan.planName,
      membershipMonths: plan.membershipMonths,
    };
  }
  return null;
}

function couponExpiryDate(coupon) {
  const raw = coupon?.expiryDate;
  if (!raw) return null;
  if (typeof raw?.toDate === "function") return raw.toDate();
  const text = String(raw).trim();
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 23, 59, 59, 999);
  }
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// Returns { finalAmount, couponRef, couponCode } or throws with a
// user-facing message. Mirrors frontend validateCoupon + discount math
// (flat coupons subtract rupees, percentage coupons subtract percent).
async function priceWithCoupon(plan, couponCode) {
  const code = String(couponCode || "").trim().toUpperCase();
  if (!code) return { finalAmount: plan.price, couponRef: null, couponCode: null };
  let snapshot = await firestore.collection("coupons").where("code", "==", code).limit(1).get();
  let couponDoc = snapshot.empty ? null : snapshot.docs[0];
  if (!couponDoc) {
    const byId = await firestore.collection("coupons").doc(code).get();
    if (byId.exists) couponDoc = byId;
  }
  if (!couponDoc) throw new Error("Invalid coupon code");
  const coupon = couponDoc.data();
  if (coupon.active === false) throw new Error("This coupon is no longer active");
  const expiry = couponExpiryDate(coupon);
  if (expiry && expiry < new Date()) throw new Error("This coupon has expired");
  const maxUses = Number(coupon.maxUses || 0);
  if (maxUses > 0 && Number(coupon.usedCount || 0) >= maxUses) {
    throw new Error("This coupon has reached its usage limit");
  }
  const minAmount = Number(coupon.minAmount || 0);
  if (minAmount > 0 && plan.price < minAmount) {
    throw new Error(`This coupon needs a minimum purchase of ₹${minAmount}`);
  }
  let finalAmount;
  if (coupon.type === "flat") {
    finalAmount = plan.price - Number(coupon.discount || coupon.discountAmount || coupon.amount || 0);
  } else {
    const percent = Number(coupon.discountPercent || coupon.discount || coupon.percentage || 0);
    const flat = Number(coupon.discountAmount || coupon.amount || 0);
    finalAmount = percent > 0 ? plan.price - (plan.price * percent) / 100 : plan.price - flat;
  }
  finalAmount = Math.max(0, Math.round(finalAmount));
  return { finalAmount, couponRef: couponDoc.ref, couponCode: code };
}

// Coupon preview: sirf exact code ka discount batata hai, saare codes
// list nahi hote. Final price /create-order hi tay karta hai.
app.post("/api/coupons/validate", strictLimiter, async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    if (!code || code.length > 40) return res.status(400).json({ error: "Invalid coupon code" });
    let snapshot = await firestore.collection("coupons").where("code", "==", code).limit(1).get();
    let couponDoc = snapshot.empty ? null : snapshot.docs[0];
    if (!couponDoc) {
      const byId = await firestore.collection("coupons").doc(code).get();
      if (byId.exists) couponDoc = byId;
    }
    if (!couponDoc) return res.status(404).json({ error: "Invalid coupon code" });
    const coupon = couponDoc.data();
    if (coupon.active === false) return res.status(400).json({ error: "This coupon is no longer active" });
    const expiry = couponExpiryDate(coupon);
    if (expiry && expiry < new Date()) return res.status(400).json({ error: "This coupon has expired" });
    const maxUses = Number(coupon.maxUses || 0);
    if (maxUses > 0 && Number(coupon.usedCount || 0) >= maxUses) {
      return res.status(400).json({ error: "This coupon has reached its usage limit" });
    }
    return res.json({ coupon: {
      code,
      type: coupon.type || null,
      discount: Number(coupon.discount || 0),
      discountPercent: Number(coupon.discountPercent || coupon.percentage || 0),
      discountAmount: Number(coupon.discountAmount || coupon.amount || 0),
      minAmount: Number(coupon.minAmount || 0),
      active: true,
    }});
  } catch (error) {
    console.error("coupon validate failed:", error.message);
    return res.status(500).json({ error: "Error verifying coupon" });
  }
});

app.post("/create-order", paymentLimiter, verifyToken, async (req, res) => {
  try {
    const { purchaseType, planId, couponCode } = req.body;
    const partnerId = String(req.body.partnerId || "").slice(0, 64);
    const plan = resolvePlan(purchaseType, planId);
    if (!plan) {
      return res.status(400).json({ success: false, message: "Invalid plan. Page refresh karke dobara try karein." });
    }
    const { finalAmount, couponCode: appliedCoupon } = await priceWithCoupon(plan, couponCode);
    if (!finalAmount || finalAmount < 1) {
      return res.status(400).json({ success: false, message: "Invalid amount" });
    }
    const order = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100),
      currency: "INR",
      receipt: "receipt_" + Date.now(),
      notes: {
        uid: req.user.uid,
        purchaseType: plan.purchaseType,
        planId: plan.planId,
        couponCode: appliedCoupon || "",
        partnerId: partnerId || "",
      },
    });
    res.json({ ...order, finalAmount, originalPrice: plan.price });
  } catch (error) {
    const userMessages = ["Invalid coupon code", "This coupon is no longer active",
      "This coupon has expired", "This coupon has reached its usage limit"];
    if (userMessages.includes(error.message) || error.message.startsWith("This coupon needs")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error("create-order failed:", error.message);
    return res.status(500).json({ success: false, message: "Order nahi ban paya. Thodi der me dobara try karein." });
  }
});

app.post("/verify-payment", paymentLimiter, verifyToken, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: "Missing payment details" });
    }
    const expectedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id).digest("hex");
    const sigOk = expectedSignature.length === String(razorpay_signature).length
      && crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(String(razorpay_signature)));
    if (!sigOk) return res.status(400).json({ success: false, message: "Invalid Signature" });

    // Trust Razorpay's records, not the client's amount/plan claims.
    const [order, payment] = await Promise.all([
      razorpay.orders.fetch(razorpay_order_id),
      razorpay.payments.fetch(razorpay_payment_id),
    ]);
    const paidAmount = Number(order.amount) / 100;
    if (payment.order_id !== razorpay_order_id
        || Number(payment.amount) !== Number(order.amount)
        || !["captured", "authorized"].includes(payment.status)) {
      return res.status(400).json({ success: false, message: "Payment not captured" });
    }
    const notes = order.notes || {};
    if (notes.uid && notes.uid !== req.user.uid) {
      return res.status(403).json({ success: false, message: "Payment belongs to another account" });
    }
    let plan = resolvePlan(notes.purchaseType, notes.planId);
    if (!plan) {
      // Order created before this backend deploy (notes carry no plan).
      // Infer only from exact catalog amounts; anything else needs support.
      const legacy = { 999: ["course", "basic"], 6999: ["course", "premium"], 9999: ["course", "pro-mentorship"] }[paidAmount];
      if (legacy) plan = resolvePlan(legacy[0], legacy[1]);
    }
    if (!plan) {
      return res.status(400).json({ success: false, message: "Plan pehchana nahi gaya. Payment ID ke saath support se sampark karein." });
    }
    const partnerId = notes.partnerId || req.body.partnerId || "";
    const couponCode = notes.couponCode || "";
    const uid = req.user.uid;
    const email = req.user.email || "";
    const nowIso = new Date().toISOString();

    // Resolve partner + coupon refs before the transaction.
    let partnerRef = null;
    if (partnerId) {
      partnerRef = firestore.collection("partners").doc(partnerId);
      const byCode = await firestore.collection("partners")
        .where("partnerId", "==", partnerId).limit(1).get();
      if (!byCode.empty) partnerRef = byCode.docs[0].ref;
    }
    let couponRef = null;
    if (couponCode) {
      const byCode = await firestore.collection("coupons")
        .where("code", "==", couponCode).limit(1).get();
      if (!byCode.empty) couponRef = byCode.docs[0].ref;
      else {
        const byId = await firestore.collection("coupons").doc(couponCode).get();
        if (byId.exists) couponRef = byId.ref;
      }
    }

    const paymentRef = firestore.collection("paymentRecords").doc(razorpay_payment_id);
    const purchaseRef = firestore.collection("purchases").doc(uid);
    const membershipRef = firestore.collection("memberships").doc(uid);
    const saleRef = firestore.collection("sales").doc(razorpay_order_id);
    const digitalRef = firestore.collection("digitalPurchases").doc(uid);

    const result = await firestore.runTransaction(async (transaction) => {
      const paymentDoc = await transaction.get(paymentRef);
      if (paymentDoc.exists) {
        if (paymentDoc.data().uid !== uid) throw new Error("Payment belongs to another account");
        return { alreadyProcessed: true };
      }
      const membershipDoc = plan.membershipMonths ? await transaction.get(membershipRef) : null;
      const partnerDoc = partnerRef ? await transaction.get(partnerRef) : null;
      const saleDoc = partnerRef ? await transaction.get(saleRef) : null;
      const couponDoc = couponRef ? await transaction.get(couponRef) : null;
      const digitalDoc = plan.purchaseType === "digital" ? await transaction.get(digitalRef) : null;

      transaction.set(paymentRef, {
        uid, email,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        purchaseType: plan.purchaseType,
        planId: plan.planId,
        paidAmount,
        appliedCoupon: couponCode || null,
        referredBy: partnerId || null,
        status: "paid",
        verifiedAt: FieldValue.serverTimestamp(),
      });

      if (plan.purchaseType === "course") {
        transaction.set(purchaseRef, {
          uid,
          email,
          planId: plan.planId,
          planName: plan.planName,
          originalPrice: plan.price,
          paidAmount,
          course: paidAmount,
          appliedCoupon: couponCode || null,
          referredBy: partnerId || null,
          paymentId: razorpay_payment_id,
          orderId: razorpay_order_id,
          purchased: true,
          paymentStatus: "paid",
          purchasedAt: nowIso,
        }, { merge: true });
      }

      if (plan.purchaseType === "digital") {
        const existingProducts = digitalDoc?.exists ? (digitalDoc.data().products || {}) : {};
        transaction.set(digitalRef, {
          uid,
          email,
          products: {
            ...existingProducts,
            [plan.planId]: {
              planName: plan.planName,
              originalPrice: plan.price,
              paidAmount,
              appliedCoupon: couponCode || null,
              referredBy: partnerId || null,
              paymentId: razorpay_payment_id,
              orderId: razorpay_order_id,
              paymentStatus: "paid",
              purchasedAt: nowIso,
            },
          },
          updatedAt: nowIso,
        }, { merge: true });
      }

      if (plan.membershipMonths) {
        // Extend from current expiry if still active, else from now.
        let base = new Date();
        const existing = membershipDoc?.exists ? membershipDoc.data() : null;
        const existingExpiry = existing?.expiryDate || existing?.expiresAt;
        if (existing && String(existing.status || "").toLowerCase() === "active" && existingExpiry) {
          const parsed = new Date(existingExpiry);
          if (!Number.isNaN(parsed.getTime()) && parsed > base) base = parsed;
        }
        const expiry = new Date(base);
        expiry.setMonth(expiry.getMonth() + plan.membershipMonths);
        const membership = {
          uid,
          email,
          plan: plan.membershipPlan,
          status: "active",
          expiresAt: expiry.toISOString(),
          expiryDate: expiry.toISOString(),
          purchasedAt: nowIso,
          paymentId: razorpay_payment_id,
          orderId: razorpay_order_id,
        };
        if (plan.purchaseType === "membership") {
          membership.originalPrice = plan.price;
          membership.paidAmount = paidAmount;
          membership.appliedCoupon = couponCode || null;
          membership.referredBy = partnerId || null;
        }
        transaction.set(membershipRef, membership, { merge: true });
      }

      if (couponDoc?.exists) {
        transaction.update(couponRef, {
          usedCount: Number(couponDoc.data().usedCount || 0) + 1,
        });
      }

      if (partnerDoc?.exists && partnerDoc.data().status === "approved" && !saleDoc.exists
          && partnerRef.id !== uid) { // khud ki kharid par commission nahi
        const commissionPercentage = Math.min(100, Math.max(0, Number(partnerDoc.data().commissionPercentage) || 20));
        const commissionAmount = (paidAmount * commissionPercentage) / 100;
        transaction.set(saleRef, {
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          buyerUid: uid,
          partnerId,
          partnerUid: partnerRef.id,
          amountPaid: paidAmount,
          commissionAmount,
          commissionPercentage,
          timestamp: FieldValue.serverTimestamp(),
          status: "successful",
        });
        transaction.update(partnerRef, {
          walletBalance: (partnerDoc.data().walletBalance || 0) + commissionAmount,
          totalEarned: (partnerDoc.data().totalEarned || 0) + commissionAmount,
          totalSalesCount: (partnerDoc.data().totalSalesCount || 0) + 1,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return { alreadyProcessed: false };
    });

    if (!result.alreadyProcessed && email) {
      await sendPaymentEmail(email, paidAmount, razorpay_payment_id);
    }
    return res.json({
      success: true,
      paidAmount,
      alreadyProcessed: result.alreadyProcessed,
      purchaseType: plan.purchaseType,
      planId: plan.planId,
      message: "Verified",
    });
  } catch (err) {
    console.error("verify-payment failed:", err.message);
    if (err.message === "Payment belongs to another account") {
      return res.status(403).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Payment verify nahi ho paya. Payment ID ke saath support se sampark karein." });
  }
});

// ---------- Digital Store (₹99 ebook + journal bundle) ----------
// Download sirf entitled buyer (ya admin) ko backend se milta hai;
// PDF public folder me nahi hai, isliye direct link se free nahi milega.
const DIGITAL_BUNDLE_ID = "ebook-journal-bundle";
async function hasDigitalBundle(uid, email) {
  if (email === "stockscorcher@gmail.com") return true;
  const doc = await firestore.collection("digitalPurchases").doc(uid).get();
  const product = doc.exists ? doc.data().products?.[DIGITAL_BUNDLE_ID] : null;
  return product?.paymentStatus === "paid";
}

app.get("/api/digital/my-products", strictLimiter, verifyToken, async (req, res) => {
  try {
    const owned = await hasDigitalBundle(req.user.uid, req.user.email || "");
    return res.json({ products: owned ? [DIGITAL_BUNDLE_ID] : [] });
  } catch (error) {
    console.error("digital my-products failed:", error.message);
    return res.status(500).json({ error: "Products load nahi ho paye." });
  }
});

app.get("/api/digital/download/:item", strictLimiter, verifyToken, async (req, res) => {
  try {
    const owned = await hasDigitalBundle(req.user.uid, req.user.email || "");
    if (!owned) {
      return res.status(403).json({ error: "Pehle ₹99 bundle kharidein, phir download milega." });
    }
    if (req.params.item === "ebook") {
      const path = require("path");
      return res.download(
        path.join(__dirname, "files", "stock-scorcher-beginner-notes.pdf"),
        "stock-scorcher-beginner-notes.pdf"
      );
    }
    if (req.params.item === "journal") {
      const rows = [
        ["Date","Symbol","Setup","Entry Reason","Entry Price","Stop Loss","Target Plan","Quantity","Risk Amount","Emotion","Result","Lesson"],
        ["2027-01-02","EXAMPLE","Practice only","Trend + support samajhne ke liye","","","","","","Calm","","Galti se kya seekha"],
      ];
      const csv = rows.map(r => r.map(v => `"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
      res.setHeader("Content-Type", "text/csv;charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="stock-scorcher-trading-journal-template.csv"');
      return res.send(csv);
    }
    return res.status(404).json({ error: "Item nahi mila." });
  } catch (error) {
    console.error("digital download failed:", error.message);
    return res.status(500).json({ error: "Download nahi ho paya. Dobara try karein." });
  }
});

const MIN_WITHDRAWAL_AMOUNT = 500;
const ADMIN_EMAIL = "stockscorcher@gmail.com";

function serializeWithdrawal(doc) {
  const data = doc.data();
  const out = { id: doc.id, ...data };
  for (const key of ["requestedAt", "paidAt", "rejectedAt", "updatedAt"]) {
    if (out[key] && typeof out[key].toDate === "function") {
      out[key] = out[key].toDate().toISOString();
    }
  }
  out.status = String(out.status || "pending").toLowerCase();
  return out;
}

function sortWithdrawals(list) {
  return list.sort((a, b) => String(b.requestedAt || "").localeCompare(String(a.requestedAt || "")));
}

// Partner APIS
app.post("/api/partners/apply", strictLimiter, verifyToken, async (req, res) => {
  try {
    const { uid } = req.body;
    if (req.user.uid !== uid) return res.status(403).json({ error: "Forbidden" });
    const email = req.user.email || "";
    const fullName = String(req.body.fullName || "").trim().slice(0, 100);
    const phone = String(req.body.phone || "").trim().slice(0, 20);
    const promotionMethod = String(req.body.promotionMethod || "").trim().slice(0, 500);
    const upiId = String(req.body.payoutDetails?.upiId || "").trim();
    if (!fullName) return res.status(400).json({ error: "Naam zaroori hai." });
    if (upiId && !/^[\w.\-]{2,}@[a-zA-Z][a-zA-Z0-9.\-]{1,}$/.test(upiId)) {
      return res.status(400).json({ error: "Sahi UPI ID daalein (jaise naam@okhdfcbank)." });
    }
    const payoutDetails = upiId ? { upiId } : {};
    const partnerRef = firestore.collection("partners").doc(uid);
    const existing = await partnerRef.get();
    if (existing.exists) {
      return res.status(200).json({ message: "Already applied", status: existing.data().status });
    }
    const shortUid = uid.substring(0, 6).toUpperCase();
    await partnerRef.set({
      uid, email, personalInfo: { name: fullName }, phone, promotionMethod, payoutDetails,
      partnerId: `SSC${shortUid}`, status: "pending", commissionPercentage: 20, 
      walletBalance: 0, totalEarned: 0, totalSalesCount: 0, appliedAt: FieldValue.serverTimestamp()
    });
    res.status(201).json({ message: "Submitted" });
  } catch (error) { res.status(500).json({ error: "Failed" }); }
});

// 🔥 NEW STATUS CHECK ROUTE 🔥
app.get("/api/partners/status/:uid", verifyToken, async (req, res) => {
  try {
    const { uid } = req.params;
    if (req.user.uid !== uid) return res.status(403).json({ error: "Forbidden" });

    const partnerDoc = await firestore.collection("partners").doc(uid).get();
    if (!partnerDoc.exists) {
      return res.status(404).json({ exists: false });
    }

    res.status(200).json({ exists: true, data: partnerDoc.data() });
  } catch (error) {
    res.status(500).json({ error: "Failed to check status" });
  }
});

app.get("/api/partners/analytics/:partnerId", verifyToken, async (req, res) => {
  try {
    let partnerDoc = await firestore.collection("partners").doc(req.params.partnerId).get();
    if (!partnerDoc.exists) {
      const byCode = await firestore.collection("partners")
        .where("partnerId", "==", req.params.partnerId).limit(1).get();
      if (!byCode.empty) partnerDoc = byCode.docs[0];
    }
    if (partnerDoc.exists && req.user.uid !== partnerDoc.id && req.user.email !== "stockscorcher@gmail.com") {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (!partnerDoc.exists) return res.status(404).json({ error: "Not found" });
    res.status(200).json(partnerDoc.data());
  } catch (error) { res.status(500).json({ error: "Failed" }); }
});

// Legacy MemberDashboard affiliate withdrawal. Client Firestore writes to
// withdrawals/affiliates are denied by rules, so this runs server-side in
// one transaction (decrement pendingPayout + create pending request).
app.post("/api/affiliates/withdraw", strictLimiter, verifyToken, async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const upiId = String(req.body.upiId || "").trim();
    if (!Number.isFinite(amount) || amount <= 0
        || Math.round(amount * 100) !== amount * 100) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    if (amount < MIN_WITHDRAWAL_AMOUNT) {
      return res.status(400).json({ error: `Minimum withdrawal amount is ₹${MIN_WITHDRAWAL_AMOUNT}` });
    }
    if (!/^[\w.\-]{2,}@[a-zA-Z][a-zA-Z0-9.\-]{1,}$/.test(upiId)) {
      return res.status(400).json({ error: "Sahi UPI ID daalein (jaise naam@okhdfcbank)." });
    }
    const uid = req.user.uid;
    const affiliateRef = firestore.collection("affiliates").doc(uid);
    const userRef = firestore.collection("users").doc(uid);
    const withdrawalRef = firestore.collection("withdrawals").doc();
    await firestore.runTransaction(async (transaction) => {
      const affiliateDoc = await transaction.get(affiliateRef);
      const userDoc = await transaction.get(userRef);
      if (!affiliateDoc.exists) throw new Error("Affiliate balance nahi mila.");
      const pendingPayout = Number(affiliateDoc.data().pendingPayout || 0);
      if (amount > pendingPayout) throw new Error("Amount exceeds your pending balance!");
      const name = userDoc.exists
        ? (userDoc.data().fullName || userDoc.data().displayName || "Partner")
        : (req.user.name || "Partner");
      transaction.update(affiliateRef, { pendingPayout: pendingPayout - amount });
      transaction.set(withdrawalRef, {
        uid,
        partnerId: uid,
        partnerName: name,
        partnerEmail: req.user.email || "",
        email: req.user.email || "",
        name,
        amount,
        status: "pending",
        source: "affiliate",
        refundTarget: "affiliates.pendingPayout",
        requestedAt: FieldValue.serverTimestamp(),
        paymentMethod: "UPI",
        payoutDetails: { upiId },
      });
    });
    res.status(200).json({ message: "Requested", withdrawalId: withdrawalRef.id, status: "pending" });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

// Public-safe partner views. Full partner docs contain wallet/UPI/email/
// phone/commission and Firestore rules cannot redact fields, so leaderboard
// and profile read only these display-safe fields from the backend.
function publicPartner(doc) {
  const data = doc.data();
  return {
    partnerId: data.partnerId || "",
    name: data.personalInfo?.name || "Partner",
    totalSalesCount: Number(data.totalSalesCount || 0),
  };
}

let leaderboardCache = { at: 0, data: null };
app.get("/api/partners/leaderboard", publicLimiter, async (req, res) => {
  try {
    if (leaderboardCache.data && Date.now() - leaderboardCache.at < 60 * 1000) {
      return res.status(200).json(leaderboardCache.data);
    }
    const snapshot = await firestore.collection("partners")
      .where("status", "==", "approved").get();
    const leaders = snapshot.docs
      .map(publicPartner)
      .filter((p) => p.partnerId && p.totalSalesCount > 0)
      .sort((a, b) => b.totalSalesCount - a.totalSalesCount)
      .slice(0, 10)
      .map((p, index) => ({ ...p, rank: index + 1 }));
    leaderboardCache = { at: Date.now(), data: leaders };
    res.status(200).json(leaders);
  } catch (error) { res.status(500).json({ error: "Failed to load leaderboard" }); }
});

app.get("/api/partners/public/:partnerId", publicLimiter, async (req, res) => {
  try {
    const snapshot = await firestore.collection("partners")
      .where("partnerId", "==", req.params.partnerId).limit(1).get();
    if (snapshot.empty || snapshot.docs[0].data().status !== "approved") {
      return res.status(404).json({ error: "Partner not found" });
    }
    res.status(200).json(publicPartner(snapshot.docs[0]));
  } catch (error) { res.status(500).json({ error: "Failed to load partner" }); }
});

app.post("/api/partners/withdraw", strictLimiter, verifyToken, async (req, res) => {
  try {
    const partnerId = req.user.uid;
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0
        || Math.round(amount * 100) !== amount * 100) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    if (amount < MIN_WITHDRAWAL_AMOUNT) {
      return res.status(400).json({ error: `Minimum withdrawal amount is ₹${MIN_WITHDRAWAL_AMOUNT}` });
    }
    const partnerRef = firestore.collection("partners").doc(partnerId);
    const withdrawalRef = firestore.collection("withdrawals").doc();

    await firestore.runTransaction(async (transaction) => {
      const pDoc = await transaction.get(partnerRef);
      if (!pDoc.exists) throw new Error("Partner account not found. Pehle partnership ke liye apply karein.");
      const partner = pDoc.data();
      if (partner.status !== "approved") throw new Error("Sirf approved partners commission withdraw kar sakte hain.");
      if (!partner.payoutDetails?.upiId) throw new Error("Payout UPI ID profile me nahi hai. Support se sampark karein.");
      if ((partner.walletBalance || 0) < amount) throw new Error("Insufficient wallet balance");
      transaction.update(partnerRef, {
        walletBalance: (partner.walletBalance || 0) - amount,
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.set(withdrawalRef, {
        partnerId,
        partnerCode: partner.partnerId || "",
        partnerName: partner.personalInfo?.name || "Partner",
        partnerEmail: partner.email || req.user.email || "",
        amount,
        status: "pending",
        source: "partner",
        refundTarget: "partners.walletBalance",
        requestedAt: FieldValue.serverTimestamp(),
        payoutDetails: partner.payoutDetails,
      });
    });
    res.status(200).json({ message: "Requested", withdrawalId: withdrawalRef.id, status: "pending" });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.get("/api/partners/withdrawals", verifyToken, async (req, res) => {
  try {
    const snapshot = await firestore.collection("withdrawals")
      .where("partnerId", "==", req.user.uid).get();
    const withdrawals = sortWithdrawals(snapshot.docs.map(serializeWithdrawal));
    res.status(200).json(withdrawals);
  } catch (error) { res.status(500).json({ error: "Failed to fetch withdrawals" }); }
});

// Admin API
app.get("/api/admin/partners", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== "stockscorcher@gmail.com") return res.status(403).json({ error: "Admin only" });
    const snapshot = await firestore.collection("partners").get();
    const partners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(partners);
  } catch (error) { res.status(500).json({ error: "Failed to fetch" }); }
});

app.post("/api/admin/approve-partner", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== "stockscorcher@gmail.com") return res.status(403).json({ error: "Admin only" });
    const { partnerId, status } = req.body;
    const commissionPercentage = Number(req.body.commissionPercentage);
    if (!partnerId || !["approved", "pending", "rejected"].includes(status)
        || !Number.isFinite(commissionPercentage)
        || commissionPercentage < 0 || commissionPercentage > 100) {
      return res.status(400).json({ error: "Invalid partner update" });
    }
    await firestore.collection("partners").doc(String(partnerId)).update({
      status: status,
      commissionPercentage: commissionPercentage || 20,
      updatedAt: FieldValue.serverTimestamp()
    });
    res.status(200).json({ message: "Updated" });
  } catch (error) { res.status(500).json({ error: "Failed" }); }
});

app.get("/api/admin/withdrawals", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== ADMIN_EMAIL) return res.status(403).json({ error: "Admin only" });
    const snapshot = await firestore.collection("withdrawals").get();
    const withdrawals = sortWithdrawals(snapshot.docs.map(serializeWithdrawal));
    res.status(200).json(withdrawals);
  } catch (error) { res.status(500).json({ error: "Failed to fetch withdrawals" }); }
});

app.post("/api/admin/withdrawal-action", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== ADMIN_EMAIL) return res.status(403).json({ error: "Admin only" });
    const { withdrawalId, action } = req.body;
    if (!withdrawalId || !["paid", "rejected"].includes(action)) {
      return res.status(400).json({ error: "Invalid withdrawal action" });
    }
    const withdrawalRef = firestore.collection("withdrawals").doc(withdrawalId);

    const result = await firestore.runTransaction(async (transaction) => {
      const wDoc = await transaction.get(withdrawalRef);
      if (!wDoc.exists) throw new Error("Withdrawal request not found");
      const withdrawal = wDoc.data();
      const currentStatus = String(withdrawal.status || "pending").toLowerCase();
      if (currentStatus !== "pending") {
        throw new Error(`Ye request pehle hi ${currentStatus} hai. Dobara action nahi ho sakta.`);
      }
      const amount = Number(withdrawal.amount) || 0;

      if (action === "paid") {
        transaction.update(withdrawalRef, {
          status: "paid",
          paidAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        return { status: "paid", refunded: false };
      }

      // Reject: refund exactly once (status guard above prevents double-refund).
      // Partner-dashboard requests deducted partners.walletBalance;
      // legacy MemberDashboard requests deducted affiliates.pendingPayout.
      const partnerUid = withdrawal.partnerId || withdrawal.uid || "";
      let refunded = false;
      if (partnerUid) {
        const partnerRef = firestore.collection("partners").doc(partnerUid);
        const affiliateRef = firestore.collection("affiliates").doc(partnerUid);
        const partnerDoc = await transaction.get(partnerRef);
        const affiliateDoc = await transaction.get(affiliateRef);
        if (withdrawal.source === "partner" || withdrawal.refundTarget === "partners.walletBalance") {
          if (partnerDoc.exists) {
            transaction.update(partnerRef, {
              walletBalance: (partnerDoc.data().walletBalance || 0) + amount,
              updatedAt: FieldValue.serverTimestamp(),
            });
            refunded = true;
          }
        } else if (affiliateDoc.exists) {
          transaction.update(affiliateRef, {
            pendingPayout: (affiliateDoc.data().pendingPayout || 0) + amount,
          });
          refunded = true;
        } else if (partnerDoc.exists) {
          transaction.update(partnerRef, {
            walletBalance: (partnerDoc.data().walletBalance || 0) + amount,
            updatedAt: FieldValue.serverTimestamp(),
          });
          refunded = true;
        }
      }
      transaction.update(withdrawalRef, {
        status: "rejected",
        refunded,
        rejectedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { status: "rejected", refunded };
    });

    res.status(200).json({ message: "Updated", ...result });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

// Free Classes API
// Client-side Firestore reads/writes to freeClassRequests (and modules for
// approved videos) are blocked by Firestore rules, so this flow goes through
// the backend (Admin SDK) like partners/withdrawals above.
// Flow: login -> email request (pending) -> admin approval -> Day 1-3 videos.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function serializeFreeClassRequest(doc) {
  const data = doc.data();
  const out = { id: doc.id, ...data };
  for (const key of ["requestedAt", "approvedAt", "rejectedAt", "updatedAt"]) {
    if (out[key] && typeof out[key].toDate === "function") {
      out[key] = out[key].toDate().toISOString();
    }
  }
  out.status = String(out.status || "pending").toLowerCase();
  return out;
}

function freeClassRequestTime(req) {
  const t = req?.requestedAt;
  if (!t) return 0;
  if (typeof t.toMillis === "function") return t.toMillis();
  const parsed = new Date(t).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

async function latestFreeClassRequest(uid) {
  const snapshot = await firestore.collection("freeClassRequests")
    .where("uid", "==", uid).get();
  if (snapshot.empty) return null;
  return snapshot.docs
    .sort((a, b) => freeClassRequestTime(b.data()) - freeClassRequestTime(a.data()))[0];
}

app.post("/api/free-classes/request", strictLimiter, verifyToken, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const name = String(req.body.name || "").trim().slice(0, 100);
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Sahi email address daalein." });
    }
    const latest = await latestFreeClassRequest(req.user.uid);
    if (latest) {
      const status = String(latest.data().status || "pending").toLowerCase();
      if (status === "pending" || status === "approved") {
        return res.status(200).json({
          message: status === "approved"
            ? "Aapki free class access pehle se approved hai."
            : "Aapki request pehle se pending hai.",
          alreadyExists: true,
          request: serializeFreeClassRequest(latest),
        });
      }
      // Rejected ke baad dobara request allowed hai (neeche naya doc banta hai).
    }
    const requestRef = firestore.collection("freeClassRequests").doc();
    const requestData = {
      uid: req.user.uid,
      email,
      name,
      status: "pending",
      requestedAt: FieldValue.serverTimestamp(),
    };
    await requestRef.set(requestData);
    // Weekly free lesson list me bhi jodo (best effort — request isse fail nahi hogi)
    try {
      await firestore.collection("subscribers").add({
        email,
        subscribedAt: FieldValue.serverTimestamp(),
        source: "Free Classes Request",
      });
    } catch (subErr) {
      console.warn("Subscriber add failed (request saved):", subErr.message);
    }
    res.status(201).json({
      message: "Request bhej di gayi hai!",
      alreadyExists: false,
      request: {
        id: requestRef.id,
        uid: req.user.uid,
        email,
        name,
        status: "pending",
        requestedAt: new Date().toISOString(),
      },
    });
  } catch (error) { res.status(500).json({ error: "Request nahi bhej payi. Thodi der me dobara try karein." }); }
});

app.get("/api/free-classes/my-status", verifyToken, async (req, res) => {
  try {
    const latest = await latestFreeClassRequest(req.user.uid);
    res.status(200).json({
      request: latest ? serializeFreeClassRequest(latest) : null,
    });
  } catch (error) { res.status(500).json({ error: "Failed to check free class status" }); }
});

app.get("/api/free-classes/videos", verifyToken, async (req, res) => {
  try {
    const latest = await latestFreeClassRequest(req.user.uid);
    const status = latest
      ? String(latest.data().status || "pending").toLowerCase()
      : null;
    if (status !== "approved") {
      return res.status(403).json({ error: "Free classes ke liye pehle approval chahiye." });
    }
    // Sirf Day 1-3 ke title + video bhejo (pdf/paid links kabhi nahi).
    // Saare modules padh kar filter karte hain kyunki purane docs me day
    // string bhi ho sakta hai; modules kul ~21 hi hain.
    const snapshot = await firestore.collection("modules").get();
    const videos = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((m) => [1, 2, 3].includes(Number(m.day)))
      .sort((a, b) => Number(a.day) - Number(b.day))
      .map((m) => ({
        id: m.id,
        day: Number(m.day),
        title: m.title || "",
        video: m.video || "",
      }));
    res.status(200).json({ videos });
  } catch (error) { res.status(500).json({ error: "Failed to load free classes" }); }
});

app.get("/api/admin/free-class-requests", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== ADMIN_EMAIL) return res.status(403).json({ error: "Admin only" });
    const snapshot = await firestore.collection("freeClassRequests").get();
    const requests = snapshot.docs
      .sort((a, b) => freeClassRequestTime(b.data()) - freeClassRequestTime(a.data()))
      .map(serializeFreeClassRequest);
    res.status(200).json(requests);
  } catch (error) { res.status(500).json({ error: "Failed to fetch free class requests" }); }
});

app.post("/api/admin/free-class-action", verifyToken, async (req, res) => {
  try {
    if (req.user.email !== ADMIN_EMAIL) return res.status(403).json({ error: "Admin only" });
    const { requestId, action } = req.body;
    if (!requestId || !["approved", "rejected"].includes(action)) {
      return res.status(400).json({ error: "Invalid free class action" });
    }
    const requestRef = firestore.collection("freeClassRequests").doc(requestId);
    const result = await firestore.runTransaction(async (transaction) => {
      const rDoc = await transaction.get(requestRef);
      if (!rDoc.exists) throw new Error("Free class request not found");
      const currentStatus = String(rDoc.data().status || "pending").toLowerCase();
      if (currentStatus === action) {
        return { status: action, alreadyDone: true };
      }
      // Pending -> approved/rejected, aur galti sudharne ke liye
      // approved <-> rejected correction bhi allowed hai.
      transaction.update(requestRef, {
        status: action,
        ...(action === "approved"
          ? { approvedAt: FieldValue.serverTimestamp() }
          : { rejectedAt: FieldValue.serverTimestamp() }),
        updatedAt: FieldValue.serverTimestamp(),
        reviewedBy: req.user.email,
      });
      return { status: action, alreadyDone: false };
    });
    res.status(200).json({ message: "Updated", ...result });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => { console.log(`🚀 Server Running on Port ${PORT}`); });