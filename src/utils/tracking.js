import { captureReferralCode, getStoredReferralCode } from "./partner";

export const captureReferral = () => {
  try {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) captureReferralCode(ref);
  } catch (error) {
    console.error("Error tracking referral:", error);
  }
};

export const getActiveReferral = () => getStoredReferralCode();
