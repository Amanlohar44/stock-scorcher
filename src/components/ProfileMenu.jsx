import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  ChevronDown,
  Crown,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  Settings,
  ShoppingBag,
  User,
  UserPlus,
} from "lucide-react";
import { auth, db } from "../firebase";

// Ek hi profile har page par: public navbar, mobile header, course/member/
// admin topbar — sab yahi component use karte hain, taaki photo, naam aur
// menu har jagah same rahe. Login na ho to icon login/register deta hai.
export default function ProfileMenu({ compact = false, showName = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const load = async (currentUser) => {
      setUser(currentUser || null);
      if (!currentUser) {
        setProfile(null);
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        if (!cancelled) setProfile(snap.exists() ? snap.data() : null);
      } catch {
        if (!cancelled) setProfile(null);
      }
    };
    const unsubscribe = onAuthStateChanged(auth, load);
    const refresh = () => load(auth.currentUser);
    window.addEventListener("profileChange", refresh);
    window.addEventListener("authChange", refresh);
    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("profileChange", refresh);
      window.removeEventListener("authChange", refresh);
    };
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const name =
    profile?.fullName ||
    profile?.displayName ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "My Profile";
  const photo = profile?.photoURL || user?.photoURL || "";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "SS";

  const logout = async () => {
    setOpen(false);
    try {
      await signOut(auth);
    } finally {
      localStorage.removeItem("stock_scorcher_logged_in");
      localStorage.removeItem("stock_scorcher_user_email");
      window.dispatchEvent(new Event("authChange"));
      navigate("/login", { replace: true });
    }
  };

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-zinc-300 transition hover:bg-yellow-400/10 hover:text-yellow-400";

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={user ? `${name} profile menu` : "Login or register"}
        aria-haspopup="menu"
        aria-expanded={open}
        title={user ? name : "My Profile"}
        className="flex items-center gap-2 rounded-full border border-yellow-500/30 bg-zinc-950 p-1 text-yellow-400 shadow-lg transition hover:border-yellow-400 active:scale-95 cursor-pointer"
      >
        {user && photo ? (
          <img
            src={photo}
            alt={name}
            className={`${compact ? "h-8 w-8" : "h-9 w-9"} rounded-full object-cover`}
          />
        ) : user ? (
          <span
            className={`${compact ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-xs"} flex items-center justify-center rounded-full bg-yellow-400 font-black text-black`}
          >
            {initials}
          </span>
        ) : (
          <span
            className={`${compact ? "h-8 w-8" : "h-9 w-9"} flex items-center justify-center rounded-full bg-yellow-400/10`}
          >
            <User size={18} />
          </span>
        )}
        {showName && user && (
          <span className="hidden max-w-28 truncate pr-1 text-xs font-bold text-white xl:block">
            {name}
          </span>
        )}
        {!compact && <ChevronDown size={14} className="mr-1 hidden sm:block" />}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-[120] mt-3 w-72 max-w-[calc(100vw-2rem)] rounded-3xl border border-yellow-500/30 bg-zinc-950 p-2 shadow-2xl"
        >
          {user === undefined ? (
            <p className="px-3 py-4 text-xs font-semibold text-zinc-400">
              Profile load ho raha hai…
            </p>
          ) : user ? (
            <>
              <div className="flex items-center gap-3 border-b border-white/10 px-3 py-3">
                {photo ? (
                  <img src={photo} alt={name} className="h-11 w-11 rounded-full object-cover" />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-yellow-400 text-sm font-black text-black">
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-white">{name}</p>
                  <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-yellow-400">
                    {user.emailVerified ? "Email verified" : "Email verify baki hai"}
                  </p>
                </div>
              </div>
              <div className="py-1">
                <Link to="/profile" className={itemClass}>
                  <Settings size={16} className="text-yellow-400" /> My Profile & Settings
                </Link>
                <Link to="/dashboard" className={itemClass}>
                  <GraduationCap size={16} className="text-yellow-400" /> Course Dashboard
                </Link>
                <Link to="/member-dashboard" className={itemClass}>
                  <Crown size={16} className="text-yellow-400" /> Member Dashboard
                </Link>
                <Link to="/partner/dashboard" className={itemClass}>
                  <Handshake size={16} className="text-yellow-400" /> Partner Dashboard
                </Link>
                <Link to="/store" className={itemClass}>
                  <ShoppingBag size={16} className="text-yellow-400" /> Digital Store
                </Link>
              </div>
              <div className="border-t border-white/10 pt-1">
                <button type="button" onClick={logout} className={`${itemClass} text-red-400 hover:bg-red-500/10 hover:text-red-300`}>
                  <LogOut size={16} /> Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-white/10 px-3 py-3">
                <p className="text-sm font-black text-white">My Profile</p>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  Register ya login karo — profile, settings, course aur downloads ek hi jagah milenge.
                </p>
              </div>
              <div className="py-1">
                <Link to="/login" className={itemClass}>
                  <LogIn size={16} className="text-yellow-400" /> Student Login
                </Link>
                <Link to="/register" className={itemClass}>
                  <UserPlus size={16} className="text-yellow-400" /> New Account Banao
                </Link>
                <Link to="/free-classes" className={itemClass}>
                  <LayoutDashboard size={16} className="text-yellow-400" /> Free Day 1–3 Classes
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
