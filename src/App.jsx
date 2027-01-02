import {
  BrowserRouter,
  Routes,
  Route,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";

const About = lazy(() => import("./pages/About"));
import Home from "./pages/Home";
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Courses = lazy(() => import("./pages/Courses"));
const Admin = lazy(() => import("./pages/Admin"));
const AiMarketingCenter = lazy(() => import("./pages/AiMarketingCenter"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate"));
const Membership = lazy(() => import("./pages/Membership"));
const MemberDashboard = lazy(() => import("./pages/MemberDashboard"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const StockAnalysis = lazy(() => import("./pages/StockAnalysis"));
const PaperTrading = lazy(() => import("./pages/PaperTrading"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const MarketNews = lazy(() => import("./pages/MarketNews"));
const StockScanner = lazy(() => import("./pages/StockScanner"));
const Community = lazy(() => import("./pages/Community"));
const ResearchVault = lazy(() => import("./pages/ResearchVault"));
const Blog = lazy(() => import("./pages/Blog"));
const FreeTools = lazy(() => import("./pages/FreeTools"));
const FreePreview = lazy(() => import("./pages/FreePreview"));
const FreeClasses = lazy(() => import("./pages/FreeClasses"));
const Calculators = lazy(() => import("./pages/Calculators"));
const DigitalStore = lazy(() => import("./pages/DigitalStore"));
const Contact = lazy(() => import("./components/Contact"));
import Layout from "./components/Layout";
import ScrollToHash from "./components/ScrollToHash";
import RouteSEO from "./components/RouteSEO";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import PremiumRoute from "./components/Protected/PremiumRoute";
import ErrorBoundary from "./components/ErrorBoundary";
const AiAssistant = lazy(() => import("./pages/AiAssistant"));
const Faq = lazy(() => import("./components/Faq"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const Reviews = lazy(() => import("./pages/Reviews"));

import { captureReferralCode } from "./utils/partner";

// Partner Network
const PartnerDashboard = lazy(() => import("./pages/partners/PartnerDashboard"));
const PartnerApply = lazy(() => import("./pages/partners/PartnerApply"));
const PartnerLeaderboard = lazy(() => import("./pages/partners/Leaderboard"));
const VerifiedProfile = lazy(() => import("./pages/partners/Profile"));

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
          <AdminRoute>
            <Admin />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/ai-marketing"
        element={
          <AdminRoute>
            <AiMarketingCenter />
          </AdminRoute>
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
        <Route path="/calculators/:slug" element={<Calculators />} />
        <Route path="/store" element={<DigitalStore />} />
        <Route path="/ebook" element={<DigitalStore />} />
        <Route path="/journal-template" element={<DigitalStore />} />
        <Route path="/glossary" element={<DigitalStore />} />
        <Route path="/help" element={<DigitalStore />} />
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

        {/* Ek hi user profile har registered student ke liye */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/member-profile"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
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

      <ErrorBoundary><Suspense fallback={<div style={{minHeight:"60vh",display:"grid",placeItems:"center",background:"#030303",color:"#fff"}}>Loading…</div>}>{isAdminRoute ? <AdminRoutes /> : <WebsiteRoutes />}</Suspense></ErrorBoundary>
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