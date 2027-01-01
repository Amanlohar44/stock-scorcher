import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { captureReferralCode, getStoredReferralCode } from "../utils/partner";

export default function useReferral() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const refCode = searchParams.get("ref");
    if (refCode) captureReferralCode(refCode);
  }, [searchParams]);

  return { getReferralCode: getStoredReferralCode };
}
