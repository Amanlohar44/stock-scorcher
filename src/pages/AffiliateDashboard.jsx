import { Navigate } from "react-router-dom";

// Legacy page: the real Growth Partner dashboard lives at /partner/dashboard.
export default function AffiliateDashboard() {
  return <Navigate to="/partner/dashboard" replace />;
}
