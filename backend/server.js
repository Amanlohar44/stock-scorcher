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

app.use(cors({
  origin: ["https://stock-scorcher-eight.vercel.app", "https://stockscorcher.com", "https://www.stockscorcher.com", "http://localhost:5173", "http://localhost:5174"],
  methods: ["GET", "POST", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

app.options("*", cors());
app.use(express.json());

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

app.post("/create-order", async (req, res) => {
  try {
    const { amount, partnerId } = req.body;
    const finalAmount = Number(amount);
    if (!finalAmount || finalAmount < 1) return res.status(400).json({ success: false, message: "Invalid amount" });

    const order = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100),
      currency: "INR",
      receipt: "receipt_" + Date.now(),
      notes: { partnerId: partnerId || "" }
    });
    res.json({ ...order, finalAmount });
  } catch (error) { res.status(500).json({ success: false, error: error.message }); }
});

app.post("/verify-payment", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, email, amount, partnerId } = req.body;
    const expectedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id).digest("hex");

    if (expectedSignature !== razorpay_signature) return res.status(400).json({ success: false, message: "Invalid Signature" });

    if (partnerId) {
      try {
        // Referral links carry the public SSC code (partnerId field);
        // the partners doc id is the partner's uid. Resolve code -> doc.
        let partnerRef = firestore.collection("partners").doc(partnerId);
        const byCode = await firestore.collection("partners")
          .where("partnerId", "==", partnerId).limit(1).get();
        if (!byCode.empty) partnerRef = byCode.docs[0].ref;
        const saleRef = firestore.collection("sales").doc(razorpay_order_id);

        await firestore.runTransaction(async (transaction) => {
          const partnerDoc = await transaction.get(partnerRef);
          const saleDoc = await transaction.get(saleRef);

          if (partnerDoc.exists && partnerDoc.data().status === "approved" && !saleDoc.exists) {
            const commissionPercentage = partnerDoc.data().commissionPercentage || 20; 
            const commissionAmount = (amount * commissionPercentage) / 100; 

            transaction.set(saleRef, { orderId: razorpay_order_id, partnerId, partnerUid: partnerRef.id, amountPaid: amount, commissionAmount, commissionPercentage, timestamp: FieldValue.serverTimestamp(), status: "successful" });
            transaction.update(partnerRef, {
              walletBalance: (partnerDoc.data().walletBalance || 0) + commissionAmount,
              totalEarned: (partnerDoc.data().totalEarned || 0) + commissionAmount,
              totalSalesCount: (partnerDoc.data().totalSalesCount || 0) + 1,
              updatedAt: FieldValue.serverTimestamp()
            });
          }
        });
      } catch (e) { console.error("Commission Error:", e); }
    }
    if (email) await sendPaymentEmail(email, amount, razorpay_payment_id);
    return res.json({ success: true, paidAmount: amount, message: "Verified" });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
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
app.post("/api/partners/apply", verifyToken, async (req, res) => {
  try {
    const { uid, email, fullName, phone, promotionMethod, payoutDetails } = req.body;
    if (req.user.uid !== uid) return res.status(403).json({ error: "Forbidden" });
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

app.post("/api/partners/withdraw", verifyToken, async (req, res) => {
  try {
    const partnerId = req.user.uid;
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) return res.status(400).json({ error: "Invalid amount" });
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
    const { partnerId, status, commissionPercentage } = req.body;
    await firestore.collection("partners").doc(partnerId).update({
      status: status,
      commissionPercentage: Number(commissionPercentage) || 20,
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

app.post("/api/free-classes/request", verifyToken, async (req, res) => {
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