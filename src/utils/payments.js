// Shared helpers for purchase records and coupons.
//
// Purchase documents were written by different checkout flows with
// different field names: Pricing.jsx stored the amount in both
// `course` and `paidAmount`, while Courses.jsx stored only
// `paidAmount`. Reading only `course` made real payments show as ₹0
// in the admin panel, so always resolve the amount through here.

export function getPurchaseAmount(item) {
  if (!item) return 0;
  const amount = Number(item.paidAmount ?? item.course ?? item.amount ?? 0);
  return Number.isFinite(amount) ? amount : 0;
}

export function isPaidPurchase(item) {
  return String(item?.paymentStatus || "").toLowerCase() === "paid";
}

// expiryDate is stored as a "YYYY-MM-DD" string from the admin date
// input, but tolerate Firestore timestamps / Date objects too.
export function getCouponExpiry(coupon) {
  const raw = coupon?.expiryDate;
  if (!raw) return null;
  if (typeof raw?.toDate === "function") return raw.toDate();
  if (raw instanceof Date) return raw;
  if (typeof raw === "object" && raw.seconds) return new Date(raw.seconds * 1000);
  const text = String(raw).trim();
  // Date-only values expire at the end of that day (local time).
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    return new Date(
      Number(dateOnly[1]),
      Number(dateOnly[2]) - 1,
      Number(dateOnly[3]),
      23,
      59,
      59,
      999
    );
  }
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isCouponExpired(coupon, now = new Date()) {
  const expiry = getCouponExpiry(coupon);
  return Boolean(expiry && expiry < now);
}

// Returns an error message when the coupon cannot be used for a
// purchase of `price`, or null when it is valid.
export function validateCoupon(coupon, price) {
  if (!coupon) return "Invalid coupon code";
  if (coupon.active === false) return "This coupon is no longer active";
  if (isCouponExpired(coupon)) return "This coupon has expired";
  const maxUses = Number(coupon.maxUses || 0);
  if (maxUses > 0 && Number(coupon.usedCount || 0) >= maxUses) {
    return "This coupon has reached its usage limit";
  }
  const minAmount = Number(coupon.minAmount || 0);
  if (minAmount > 0 && Number(price || 0) < minAmount) {
    return `This coupon needs a minimum purchase of ₹${minAmount.toLocaleString("en-IN")}`;
  }
  return null;
}

// Coupon preview backend se hota hai (exact code match), taaki signed-in
// user Firestore se saare coupon codes list na kar sake. Final price
// hamesha backend /create-order hi tay karta hai.
export async function fetchCouponByCode(code, apiBaseUrl) {
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return null;
  const res = await fetch(`${apiBaseUrl}/api/coupons/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: clean }),
  });
  if (res.status === 404) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Error verifying coupon");
  return data.coupon || null;
}
