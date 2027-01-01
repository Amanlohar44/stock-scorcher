import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

// This page must not claim success just because someone opened the URL.
// It checks the signed-in user's real entitlement (paid course or active
// membership) before saying anything is unlocked.
export default function PaymentSuccess() {
  const [state, setState] = useState("checking"); // checking | unlocked | pending | logged-out

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState("logged-out");
        return;
      }
      try {
        const [purchaseSnap, membershipSnap] = await Promise.all([
          getDoc(doc(db, "purchases", user.uid)),
          getDoc(doc(db, "memberships", user.uid)),
        ]);
        const purchase = purchaseSnap.exists() ? purchaseSnap.data() : null;
        const paidCourse =
          purchase?.purchased === true &&
          ["paid", "PAID", "Paid"].includes(purchase?.paymentStatus);

        const membership = membershipSnap.exists() ? membershipSnap.data() : null;
        const expiryRaw = membership?.expiryDate || membership?.expiresAt;
        const expiry = expiryRaw
          ? new Date(expiryRaw?.toDate ? expiryRaw.toDate() : expiryRaw)
          : null;
        const activeMembership =
          ["active", "ACTIVE", "Active"].includes(membership?.status) &&
          (!expiry || Number.isNaN(expiry.getTime()) || expiry > new Date());

        setState(paidCourse || activeMembership ? "unlocked" : "pending");
      } catch (error) {
        console.error("Payment status check error:", error);
        setState("pending");
      }
    });
    return () => unsubscribe();
  }, []);

  const content = {
    checking: {
      icon: "⏳",
      title: "Payment Status Check Ho Raha Hai",
      titleClass: "text-yellow-400",
      body: "Ek minute rukiye, hum aapke account ka access check kar rahe hain.",
    },
    unlocked: {
      icon: "🎉",
      title: "Payment Successful",
      titleClass: "text-green-400",
      body: "Dhanyavaad! Aapka payment verify ho gaya hai aur aapka course/membership unlock hai.",
    },
    pending: {
      icon: "⏳",
      title: "Payment Confirm Hona Baaki Hai",
      titleClass: "text-yellow-400",
      body: "Abhi aapke account par paid course ya active membership nahi dikh raha. Agar paisa kat gaya hai to kuch der baad dobara check karein — payment verify hote hi access khul jayega.",
    },
    "logged-out": {
      icon: "🔐",
      title: "Pehle Login Karein",
      titleClass: "text-yellow-400",
      body: "Payment status dekhne ke liye usi account se login karein jisse payment kiya tha.",
    },
  }[state];

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-6">
      <div className="bg-zinc-900 border border-yellow-500/40 rounded-2xl p-10 max-w-xl w-full text-center">
        <div className="text-7xl mb-6">{content.icon}</div>

        <h1 className={`text-4xl font-bold ${content.titleClass}`}>{content.title}</h1>

        <p className="text-gray-300 mt-5 text-lg">{content.body}</p>

        <div className="mt-10 space-y-3">
          {state === "logged-out" ? (
            <Link to="/login">
              <button className="w-full bg-yellow-400 text-black py-4 rounded-xl font-bold hover:bg-yellow-300 transition cursor-pointer">
                Login Karo
              </button>
            </Link>
          ) : (
            <Link to="/dashboard">
              <button className="w-full bg-yellow-400 text-black py-4 rounded-xl font-bold hover:bg-yellow-300 transition cursor-pointer">
                🚀 Go To Dashboard
              </button>
            </Link>
          )}
          {state === "pending" && (
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-zinc-800 text-white py-4 rounded-xl font-bold hover:bg-zinc-700 transition cursor-pointer"
            >
              Dobara Check Karo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
