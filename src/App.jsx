import {
  BrowserRouter,
  Routes,
  Route,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";

import About from "./pages/About";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import Admin from "./pages/Admin";
import AiMarketingCenter from "./pages/AiMarketingCenter";
import NotFound from "./pages/NotFound";
import PaymentSuccess from "./pages/PaymentSuccess";
import VerifyCertificate from "./pages/VerifyCertificate";
import Membership from "./pages/Membership";
import MemberDashboard from "./pages/MemberDashboard";
import MemberProfile from "./pages/MemberProfile";
import StockAnalysis from "./pages/StockAnalysis";
import PaperTrading from "./pages/PaperTrading";
import Portfolio from "./pages/Portfolio";
import Watchlist from "./pages/Watchlist";
import MarketNews from "./pages/MarketNews";
import StockScanner from "./pages/StockScanner";
import Community from "./pages/Community";
import ResearchVault from "./pages/ResearchVault";
import Blog from "./pages/Blog";
import FreeTools from "./pages/FreeTools";
import FreePreview from "./pages/FreePreview";
import FreeClasses from "./pages/FreeClasses";
import Calculators from "./pages/Calculators";
import Contact from "./components/Contact";
import Layout from "./components/Layout";
import ScrollToHash from "./components/ScrollToHash";
import RouteSEO from "./components/RouteSEO";
import ProtectedRoute from "./components/ProtectedRoute";
import PremiumRoute from "./components/Protected/PremiumRoute";
import AiAssistant from "./pages/AiAssistant";
import Faq from "./components/Faq";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import Reviews from "./pages/Reviews";

import { captureReferralCode } from "./utils/partner";

// Partner Network
import PartnerDashboard from "./pages/partners/PartnerDashboard";
import PartnerApply from "./pages/partners/PartnerApply";
import PartnerLeaderboard from "./pages/partners/Leaderboard";
import VerifiedProfile from "./pages/partners/Profile";

// ==========================================
// REFERRAL TRACKING
// ==========================================
function ReferralTracker() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const refCode = searchParams.get("ref");

    if (refCode) {
      captureReferralCode(refCode);

      console.log("✅ Partner Referral Tracked:", refCode);
    }
  }, [searchParams]);

  return null;
}

// ==========================================
// ADMIN ROUTES
// NO PUBLIC LAYOUT / NAVBAR
// ==========================================
function AdminRoutes() {
  return (
    <Routes>
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <Admin />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/ai-marketing"
        element={
          <ProtectedRoute>
            <AiMarketingCenter />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

// ==========================================
// WEBSITE ROUTES
// USES PUBLIC LAYOUT / NAVBAR
// ==========================================
function WebsiteRoutes() {
  return (
    <Layout>
      <Routes>
        {/* =========================
            PUBLIC ROUTES
        ========================= */}
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/register" element={<Auth mode="signup" />} />
        <Route path="/forgot-password" element={<Auth mode="forgot" />} />

        <Route path="/courses" element={<Courses />} />
        <Route path="/about" element={<About />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/free-tools" element={<FreeTools />} />
        <Route path="/free-preview" element={<FreePreview />} />
        <Route path="/free-classes" element={<FreeClasses />} />
        <Route path="/calculators" element={<Calculators />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/membership" element={<Membership />} />
        

        <Route
          path="/payment-success"
          element={<PaymentSuccess />}
        />

        <Route
          path="/verify-certificate"
          element={<VerifyCertificate />}
        />

        <Route path="/faq" element={<Faq />} />
        <Route path="/reviews" element={<Reviews />} />

        <Route
          path="/privacy-policy"
          element={<PrivacyPolicy />}
        />

        <Route
          path="/terms-conditions"
          element={<TermsAndConditions />}
        />

        {/* =========================
            PARTNER PUBLIC ROUTES
        ========================= */}
        <Route
          path="/partner/apply"
          element={<PartnerApply />}
        />

        <Route
          path="/partner/leaderboard"
          element={<PartnerLeaderboard />}
        />

        <Route
          path="/partner/:partnerId"
          element={<VerifiedProfile />}
        />

        {/* =========================
            NORMAL PROTECTED ROUTES
        ========================= */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/partner/dashboard"
          element={
            <ProtectedRoute>
              <PartnerDashboard />
            </ProtectedRoute>
          }
        />

        {/* =========================
            PREMIUM ROUTES
        ========================= */}
        <Route
          path="/member-dashboard"
          element={
            <PremiumRoute>
              <MemberDashboard />
            </PremiumRoute>
          }
        />

        <Route
          path="/member-profile"
          element={
            <PremiumRoute>
              <MemberProfile />
            </PremiumRoute>
          }
        />

        <Route
          path="/stock-analysis"
          element={
            <PremiumRoute>
              <StockAnalysis />
            </PremiumRoute>
          }
        />

        <Route
          path="/paper-trading"
          element={
            <PremiumRoute>
              <PaperTrading />
            </PremiumRoute>
          }
        />

        <Route
          path="/portfolio"
          element={
            <PremiumRoute>
              <Portfolio />
            </PremiumRoute>
          }
        />

        <Route
          path="/watchlist"
          element={
            <PremiumRoute>
              <Watchlist />
            </PremiumRoute>
          }
        />

        <Route
          path="/market-news"
          element={
            <PremiumRoute>
              <MarketNews />
            </PremiumRoute>
          }
        />

        <Route
          path="/stock-scanner"
          element={
            <PremiumRoute>
              <StockScanner />
            </PremiumRoute>
          }
        />

        <Route
          path="/community"
          element={
            <PremiumRoute>
              <Community />
            </PremiumRoute>
          }
        />

        <Route
          path="/research-vault"
          element={
            <PremiumRoute>
              <ResearchVault />
            </PremiumRoute>
          }
        />

        <Route
          path="/ai-assistant"
          element={
            <PremiumRoute>
              <AiAssistant />
            </PremiumRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

// ==========================================
// MAIN APP
// ==========================================
function AppContent() {
  const location = useLocation();

  // IMPORTANT:
  // Every /admin route completely bypasses
  // the public Layout and Navbar.
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      <RouteSEO />
      <ScrollToHash />
      <ReferralTracker />

      {isAdminRoute ? <AdminRoutes /> : <WebsiteRoutes />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}