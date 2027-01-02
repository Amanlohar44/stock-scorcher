import {
  FaBars,
  FaHome,
  FaTachometerAlt,
  FaGraduationCap,
} from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import ProfileMenu from "../ProfileMenu";

export default function MemberTopbar({ toggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard =
    location.pathname === "/member-dashboard" ||
    location.pathname === "/dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-yellow-500/20 bg-black/95 px-4 backdrop-blur-xl md:h-20 md:px-8">

      {/* =========================
          LEFT SECTION
      ========================= */}
      <div className="flex min-w-0 items-center gap-3 md:gap-4">
        {/* Mobile Menu Trigger */}
        <button
          onClick={toggleSidebar}
          aria-label="Open menu"
          className="rounded-xl p-2 text-xl text-yellow-400 transition hover:bg-yellow-400/10 md:hidden cursor-pointer"
        >
          <FaBars />
        </button>

        {/* Title */}
        <div className="min-w-0">
          <h2 className="truncate text-base sm:text-lg font-black md:text-2xl text-white">
            Stock Scorcher <span className="text-yellow-400">Portal</span>
          </h2>
          <p className="hidden text-[10px] sm:text-xs text-zinc-400 uppercase tracking-widest font-semibold sm:block">
            Stock Market Education
          </p>
        </div>
      </div>

      {/* =========================
          RIGHT SECTION
      ========================= */}
      <div className="flex items-center gap-2 md:gap-3">

        {/* Course Dashboard Quick Button */}
        {!isDashboard && (
          <button
            onClick={() => navigate("/dashboard")}
            className="hidden lg:flex items-center gap-2 rounded-xl border border-yellow-500/30 bg-yellow-400/10 px-4 py-2 text-xs font-bold text-yellow-400 transition hover:bg-yellow-400 hover:text-black cursor-pointer shadow-md"
          >
            <FaGraduationCap className="text-sm" />
            Course Dashboard
          </button>
        )}

        {/* Member Dashboard Link */}
        {!isDashboard && (
          <button
            onClick={() => navigate("/member-dashboard")}
            className="hidden sm:flex items-center gap-2 rounded-xl border border-yellow-500/20 px-3.5 py-2 text-xs font-bold text-yellow-400 transition hover:bg-yellow-400/10 cursor-pointer"
          >
            <FaTachometerAlt />
            Member Dashboard
          </button>
        )}

        {/* Back to Website */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-xs font-bold text-gray-300 transition hover:border-yellow-400/30 hover:bg-yellow-400/10 hover:text-yellow-400 md:px-4 cursor-pointer"
        >
          <FaHome />
          <span className="hidden sm:inline">Back to Website</span>
          <span className="sm:hidden">Home</span>
        </button>

        <ProfileMenu />
      </div>

    </header>
  );
}