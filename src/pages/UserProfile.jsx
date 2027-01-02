import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  Crown,
  Download,
  GraduationCap,
  Handshake,
  Home,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Save,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { compressImageToDataUrl } from "../utils/compressImage";
import { applyTheme, getTheme } from "../components/ThemeToggle";
import ProfileMenu from "../components/ProfileMenu";

const EMPTY_PROFILE = {
  fullName: "",
  phone: "",
  whatsapp: "",
  country: "India",
  state: "",
  city: "",
  bio: "",
  language: "Hindi",
  experienceLevel: "Beginner",
  learningGoal: "Stock market basics",
  instagram: "",
  photoURL: "",
  notifications: {
    email: true,
    whatsapp: true,
    classReminders: true,
    offers: false,
  },
};

function formatDate(value) {
  if (!value) return "—";
  const date = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-zinc-400">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-yellow-400";
const cardClass =
  "rounded-3xl border border-yellow-500/20 bg-[#060606] p-5 shadow-xl sm:p-7";

export default function UserProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [status, setStatus] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(getTheme);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityBusy, setSecurityBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        navigate("/login", { replace: true });
        return;
      }
      setUser(currentUser);
      try {
        const [profileSnap, membershipSnap, purchaseSnap, digitalSnap] =
          await Promise.all([
            getDoc(doc(db, "users", currentUser.uid)),
            getDoc(doc(db, "memberships", currentUser.uid)).catch(() => null),
            getDoc(doc(db, "purchases", currentUser.uid)).catch(() => null),
            getDoc(doc(db, "digitalPurchases", currentUser.uid)).catch(() => null),
          ]);
        const data = profileSnap.exists() ? profileSnap.data() : {};
        setProfile({
          ...EMPTY_PROFILE,
          ...data,
          fullName: data.fullName || data.displayName || currentUser.displayName || "",
          photoURL: data.photoURL || currentUser.photoURL || "",
          notifications: {
            ...EMPTY_PROFILE.notifications,
            ...(data.notifications || {}),
          },
        });
        setStatus({
          membership: membershipSnap?.exists() ? membershipSnap.data() : null,
          purchase: purchaseSnap?.exists() ? purchaseSnap.data() : null,
          digital: digitalSnap?.exists() ? digitalSnap.data() : null,
        });
      } catch (err) {
        console.error("Profile load error:", err);
        setError("Profile load nahi ho paya. Internet check karke page refresh karo.");
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [navigate]);

  const providers = useMemo(
    () => user?.providerData?.map((provider) => provider.providerId) || [],
    [user]
  );
  const hasPassword = providers.includes("password");
  const displayName = profile.fullName || user?.displayName || "Stock Scorcher Student";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "SS";

  const membershipExpiry = status.membership?.expiryDate || status.membership?.expiresAt;
  const membershipActive =
    ["active", "ACTIVE", "Active"].includes(status.membership?.status) &&
    (!membershipExpiry || new Date(membershipExpiry?.toDate ? membershipExpiry.toDate() : membershipExpiry) > new Date());
  const courseActive =
    status.purchase?.purchased === true &&
    ["paid", "PAID", "Paid"].includes(status.purchase?.paymentStatus);
  const digitalActive =
    status.digital?.paymentStatus === "paid" || status.digital?.purchased === true;

  const change = (event) => {
    const { name, value } = event.target;
    setProfile((previous) => ({ ...previous, [name]: value }));
  };

  const toggleNotification = (key) => {
    setProfile((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [key]: !previous.notifications[key],
      },
    }));
  };

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      const photoURL = await compressImageToDataUrl(file);
      setProfile((previous) => ({ ...previous, photoURL }));
      setMessage("Photo select ho gayi. Neeche Save Profile dabao.");
    } catch (err) {
      setError(err.message || "Photo process nahi ho payi.");
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!user) return;
    if (!profile.fullName.trim()) {
      setError("Full name likhna zaroori hai.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const clean = {
        fullName: profile.fullName.trim(),
        displayName: profile.fullName.trim(),
        phone: profile.phone.trim(),
        whatsapp: profile.whatsapp.trim(),
        country: profile.country.trim() || "India",
        state: profile.state.trim(),
        city: profile.city.trim(),
        bio: profile.bio.trim().slice(0, 300),
        language: profile.language,
        experienceLevel: profile.experienceLevel,
        learningGoal: profile.learningGoal,
        instagram: profile.instagram.trim().replace(/^@/, ""),
        photoURL: profile.photoURL || "",
        notifications: profile.notifications,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, "users", user.uid), clean, { merge: true });
      await updateProfile(user, { displayName: clean.fullName }).catch(() => {});
      setProfile((previous) => ({ ...previous, ...clean }));
      window.dispatchEvent(new Event("profileChange"));
      window.dispatchEvent(new Event("authChange"));
      setMessage("Profile aur settings save ho gaye. Har page par yahi profile dikhega.");
    } catch (err) {
      console.error("Profile save error:", err);
      setError("Profile save nahi ho paya. Dobara try karo.");
    } finally {
      setSaving(false);
    }
  };

  const chooseTheme = (next) => {
    setTheme(applyTheme(next));
  };

  const verifyEmail = async () => {
    if (!user) return;
    setSecurityBusy(true);
    setError("");
    try {
      await sendEmailVerification(user);
      setMessage(`Verification link ${user.email} par bhej diya hai.`);
    } catch {
      setError("Verification email abhi nahi gaya. Thodi der baad try karo.");
    } finally {
      setSecurityBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!user?.email) return;
    setSecurityBusy(true);
    setError("");
    try {
      await sendPasswordResetEmail(auth, user.email);
      setMessage(`Password reset link ${user.email} par bhej diya hai.`);
    } catch {
      setError("Password reset email abhi nahi gaya. Thodi der baad try karo.");
    } finally {
      setSecurityBusy(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (newPassword.length < 6) {
      setError("New password kam se kam 6 characters ka rakho.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password aur confirm password same nahi hai.");
      return;
    }
    setSecurityBusy(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password change ho gaya.");
    } catch {
      setError("Password change nahi hua. Current password check karo.");
    } finally {
      setSecurityBusy(false);
    }
  };

  const logout = async () => {
    await signOut(auth).catch(() => {});
    localStorage.removeItem("stock_scorcher_logged_in");
    localStorage.removeItem("stock_scorcher_user_email");
    window.dispatchEvent(new Event("authChange"));
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-black text-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-yellow-400" />
          <p className="mt-3 text-xs font-black uppercase tracking-widest text-zinc-400">
            Profile load ho raha hai…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black px-4 pb-16 pt-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-yellow-400">
              Stock Scorcher Account
            </p>
            <h1 className="mt-1 text-3xl font-black sm:text-4xl">My Profile & Settings</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Ek hi profile poori website par — photo, details, theme, notifications aur security yahi se control karo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-950 px-4 py-2.5 text-xs font-bold hover:border-yellow-400/40 hover:text-yellow-400">
              <Home size={16} /> Website
            </Link>
            <ProfileMenu showName />
          </div>
        </div>

        {(message || error) && (
          <div className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${error ? "border-red-500/30 bg-red-500/10 text-red-300" : "border-green-500/30 bg-green-500/10 text-green-300"}`}>
            {error || message}
          </div>
        )}

        <section className={cardClass}>
          <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <div className="relative shrink-0">
              {profile.photoURL ? (
                <img src={profile.photoURL} alt={displayName} className="h-28 w-28 rounded-full border-2 border-yellow-400/60 object-cover shadow-xl" />
              ) : (
                <span className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-yellow-400/60 bg-yellow-400 text-3xl font-black text-black shadow-xl">
                  {initials}
                </span>
              )}
              <label className="absolute -bottom-1 -right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-yellow-400/40 bg-zinc-950 text-yellow-400 shadow-lg hover:bg-yellow-400 hover:text-black" title="Profile photo badlo">
                <Camera size={18} />
                <input type="file" accept="image/*" onChange={choosePhoto} className="hidden" />
              </label>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-3xl font-black">{displayName}</h2>
              <p className="mt-1 flex items-center justify-center gap-2 text-sm text-zinc-300 md:justify-start">
                <Mail size={16} className="text-yellow-400" /> {user?.email}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
                <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-yellow-400">
                  {membershipActive ? "Pro Member" : courseActive ? "Course Student" : "Free Student"}
                </span>
                <span className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wider ${user?.emailVerified ? "border-green-500/20 bg-green-500/10 text-green-400" : "border-red-500/20 bg-red-500/10 text-red-400"}`}>
                  {user?.emailVerified ? "Email Verified" : "Email Not Verified"}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-zinc-300">
                  Member since {formatDate(user?.metadata?.creationTime)}
                </span>
              </div>
              {profile.photoURL && (
                <button type="button" onClick={() => setProfile((p) => ({ ...p, photoURL: "" }))} className="mt-4 text-xs font-bold text-red-400 hover:text-red-300">
                  Photo hatao (phir Save karo)
                </button>
              )}
            </div>
            <button type="button" onClick={logout} className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-xs font-black uppercase tracking-wider text-red-400 transition hover:bg-red-500 hover:text-black">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icon: GraduationCap,
              title: "Course",
              value: courseActive ? "Active" : "Free / Not purchased",
              to: "/dashboard",
              action: "Course Dashboard",
            },
            {
              icon: Crown,
              title: "Membership",
              value: membershipActive ? `Active • ${formatDate(membershipExpiry)} tak` : "Free Account",
              to: membershipActive ? "/member-dashboard" : "/membership",
              action: membershipActive ? "Member Dashboard" : "Membership Dekho",
            },
            {
              icon: Download,
              title: "Ebook + Journal",
              value: digitalActive ? "₹99 Bundle Purchased" : "Not purchased",
              to: "/store",
              action: digitalActive ? "Download Page" : "Digital Store",
            },
            {
              icon: Handshake,
              title: "Partner",
              value: "Refer & Earn",
              to: "/partner/dashboard",
              action: "Partner Dashboard",
            },
          ].map(({ icon: Icon, title, value, to, action }) => (
            <Link key={title} to={to} className="rounded-3xl border border-white/10 bg-[#060606] p-5 transition hover:border-yellow-400/40">
              <Icon className="text-yellow-400" size={24} />
              <p className="mt-3 text-xs font-black uppercase tracking-wider text-zinc-500">{title}</p>
              <p className="mt-1 font-black text-white">{value}</p>
              <p className="mt-3 text-xs font-bold text-yellow-400">{action} →</p>
            </Link>
          ))}
        </div>

        <form onSubmit={saveProfile} className="grid items-start gap-6 lg:grid-cols-2">
          <section className={cardClass}>
            <h2 className="flex items-center gap-2 text-xl font-black text-yellow-400">
              <UserRound /> Personal Details
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Full Name *">
                  <input name="fullName" value={profile.fullName} onChange={change} className={inputClass} placeholder="Apna poora naam" required />
                </Field>
              </div>
              <Field label="Email (login ke liye)">
                <input value={user?.email || ""} disabled className={`${inputClass} opacity-60`} />
              </Field>
              <Field label="Phone Number">
                <input name="phone" value={profile.phone} onChange={change} className={inputClass} placeholder="+91…" inputMode="tel" />
              </Field>
              <Field label="WhatsApp Number">
                <input name="whatsapp" value={profile.whatsapp} onChange={change} className={inputClass} placeholder="+91…" inputMode="tel" />
              </Field>
              <Field label="Instagram ID">
                <input name="instagram" value={profile.instagram} onChange={change} className={inputClass} placeholder="username" />
              </Field>
              <Field label="City">
                <input name="city" value={profile.city} onChange={change} className={inputClass} placeholder="City" />
              </Field>
              <Field label="State">
                <input name="state" value={profile.state} onChange={change} className={inputClass} placeholder="State" />
              </Field>
              <Field label="Country">
                <input name="country" value={profile.country} onChange={change} className={inputClass} placeholder="India" />
              </Field>
              <Field label="Preferred Language">
                <select name="language" value={profile.language} onChange={change} className={inputClass}>
                  <option>Hindi</option>
                  <option>English</option>
                  <option>Hindi + English</option>
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Short Bio">
                  <textarea name="bio" value={profile.bio} onChange={change} maxLength={300} rows={3} className={inputClass} placeholder="Apne baare me 1–2 line…" />
                </Field>
              </div>
            </div>
          </section>

          <div className="space-y-6">
            <section className={cardClass}>
              <h2 className="flex items-center gap-2 text-xl font-black text-yellow-400">
                <BookOpen /> Learning Settings
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="Experience Level">
                  <select name="experienceLevel" value={profile.experienceLevel} onChange={change} className={inputClass}>
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </Field>
                <Field label="Learning Goal">
                  <select name="learningGoal" value={profile.learningGoal} onChange={change} className={inputClass}>
                    <option>Stock market basics</option>
                    <option>Technical analysis</option>
                    <option>Fundamental analysis</option>
                    <option>Options education</option>
                    <option>Long-term investing</option>
                    <option>Trading discipline</option>
                  </select>
                </Field>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/free-classes" className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-2.5 text-xs font-black text-yellow-400">Free Classes</Link>
                <Link to="/courses" className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black">Courses</Link>
                <Link to="/free-tools" className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black">Free Tools</Link>
                <Link to="/store" className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black"><ShoppingBag size={14} /> Store</Link>
              </div>
            </section>

            <section className={cardClass}>
              <h2 className="flex items-center gap-2 text-xl font-black text-yellow-400">
                <Settings /> Appearance & Notifications
              </h2>
              <p className="mt-4 text-xs font-bold text-zinc-400">Website Theme</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => chooseTheme("dark")} className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-black ${theme === "dark" ? "border-yellow-400 bg-yellow-400 text-black" : "border-white/10 bg-black text-white"}`}>
                  <Moon size={17} /> Dark
                </button>
                <button type="button" onClick={() => chooseTheme("light")} className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-black ${theme === "light" ? "border-yellow-400 bg-yellow-400 text-black" : "border-white/10 bg-black text-white"}`}>
                  <Sun size={17} /> Light
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {[
                  ["email", "Email updates"],
                  ["whatsapp", "WhatsApp updates"],
                  ["classReminders", "Class reminders"],
                  ["offers", "Offers & new features"],
                ].map(([key, label]) => (
                  <button key={key} type="button" onClick={() => toggleNotification(key)} className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black px-4 py-3 text-left text-sm font-semibold">
                    <span className="flex items-center gap-2"><Bell size={16} className="text-yellow-400" /> {label}</span>
                    <span className={`relative h-6 w-11 rounded-full transition ${profile.notifications[key] ? "bg-yellow-400" : "bg-zinc-700"}`}>
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${profile.notifications[key] ? "left-6" : "left-1"}`} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_25px_rgba(250,204,21,0.25)] transition hover:bg-yellow-300 disabled:opacity-50 lg:col-span-2">
            {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            {saving ? "Save ho raha hai…" : "Save Profile & Settings"}
          </button>
        </form>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className={cardClass}>
            <h2 className="flex items-center gap-2 text-xl font-black text-yellow-400">
              <ShieldCheck /> Account & Security
            </h2>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black px-4 py-3">
                <span className="text-zinc-400">Login method</span>
                <strong>{providers.includes("google.com") ? "Google" : hasPassword ? "Email + Password" : "Stock Scorcher Account"}</strong>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black px-4 py-3">
                <span className="text-zinc-400">Account created</span>
                <strong>{formatDate(user?.metadata?.creationTime)}</strong>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black px-4 py-3">
                <span className="text-zinc-400">Last login</span>
                <strong>{formatDate(user?.metadata?.lastSignInTime)}</strong>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {!user?.emailVerified && (
                <button type="button" disabled={securityBusy} onClick={verifyEmail} className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-3 text-xs font-black text-black disabled:opacity-50">
                  <CheckCircle2 size={16} /> Email Verify Karo
                </button>
              )}
              <button type="button" disabled={securityBusy} onClick={resetPassword} className="flex items-center gap-2 rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-3 text-xs font-black text-yellow-400 disabled:opacity-50">
                <KeyRound size={16} /> Password Reset Link Bhejo
              </button>
            </div>

            {hasPassword ? (
              <form onSubmit={changePassword} className="mt-6 space-y-3 border-t border-white/10 pt-6">
                <h3 className="font-black">Password Change</h3>
                <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className={inputClass} required />
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" className={inputClass} required />
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className={inputClass} required />
                <button disabled={securityBusy} className="w-full rounded-xl bg-yellow-400 px-4 py-3 text-xs font-black uppercase tracking-wider text-black disabled:opacity-50">
                  Password Update Karo
                </button>
              </form>
            ) : (
              <p className="mt-6 border-t border-white/10 pt-6 text-sm leading-relaxed text-zinc-400">
                Tum Google se login karte ho, isliye password yahan change nahi hoga. Google account ki security wahi se manage karo.
              </p>
            )}
          </section>

          <section className={cardClass}>
            <h2 className="flex items-center gap-2 text-xl font-black text-yellow-400">
              <Settings /> Help & Account Control
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              Course, payment, download ya profile me koi dikkat ho to support ko apni registered email se message karo.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a href="https://wa.me/917568216451" target="_blank" rel="noreferrer" className="rounded-xl bg-green-500 px-4 py-3 text-center text-xs font-black uppercase tracking-wider text-black">
                WhatsApp Support
              </a>
              <a href="mailto:support@stockscorcher.com" className="rounded-xl border border-white/10 bg-black px-4 py-3 text-center text-xs font-black uppercase tracking-wider">
                Email Support
              </a>
              <Link to="/help" className="rounded-xl border border-white/10 bg-black px-4 py-3 text-center text-xs font-black uppercase tracking-wider">
                Help Centre
              </Link>
              <Link to="/privacy-policy" className="rounded-xl border border-white/10 bg-black px-4 py-3 text-center text-xs font-black uppercase tracking-wider">
                Privacy Policy
              </Link>
            </div>
            <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
              <h3 className="flex items-center gap-2 font-black text-red-400"><Trash2 size={17} /> Account Delete</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Paid course/membership aur payment records ki safety ke liye account delete support verification ke baad hota hai.
              </p>
              <a
                href={`mailto:support@stockscorcher.com?subject=${encodeURIComponent("Stock Scorcher account delete request")}&body=${encodeURIComponent(`Mera Stock Scorcher account delete karna hai.\nRegistered email: ${user?.email || ""}`)}`}
                className="mt-3 inline-flex rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-black text-red-400"
              >
                Delete Request Bhejo
              </a>
            </div>
          </section>
        </div>

        <p className="text-center text-xs text-zinc-500">
          Education only — no tips, no return promises. Market risk hamesha rehta hai.
        </p>
      </div>
    </div>
  );
}
