// Shared Growth Partner helpers.
// Referral scheme: partner links are https://stockscorcher.com/?ref=SSCxxxxxx
// where SSCxxxxxx is the partner's public partnerId (partners collection,
// doc id = partner's uid, partnerId field = SSC code).

export const PARTNER_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://stock-scorcher-backend.onrender.com";

const REF_KEYS = ["stock_scorcher_partner", "stock_scorcher_ref"];
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export function captureReferralCode(refCode) {
  if (!refCode) return;
  const code = String(refCode).trim();
  if (!code) return;
  const expiry = Date.now() + THIRTY_DAYS;
  try {
    // Write both historical keys/shapes so every reader stays consistent.
    localStorage.setItem(
      "stock_scorcher_partner",
      JSON.stringify({ code, expiry })
    );
    localStorage.setItem(
      "stock_scorcher_ref",
      JSON.stringify({ partnerId: code, expiry })
    );
  } catch {
    // storage unavailable — referral simply won't persist
  }
}

export function getStoredReferralCode() {
  for (const key of REF_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const code = parsed.code || parsed.partnerId;
      if (!code) continue;
      if (parsed.expiry && Date.now() > parsed.expiry) {
        localStorage.removeItem(key);
        continue;
      }
      return code;
    } catch {
      // ignore malformed entry, try next key
    }
  }
  return null;
}

export function partnerReferralLink(partnerId) {
  return `https://stockscorcher.com/?ref=${partnerId}`;
}
