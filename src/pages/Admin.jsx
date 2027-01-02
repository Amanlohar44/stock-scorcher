import { useEffect, useState, useRef } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import JoditEditor from "jodit-react";

import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

// 🔥 ADDED FIREBASE STORAGE IMPORTS FOR SAFE MEDIA UPLOADS
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage"; 

import { auth, db } from "../firebase";

import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopbar from "../components/admin/AdminTopbar";

import StatsCards from "../components/admin/StatsCards";
import DashboardCharts from "../components/admin/DashboardCharts";
import RecentPayments from "../components/admin/RecentPayments";
import RecentActivity from "../components/admin/RecentActivity";

import AddModule from "../components/admin/AddModule";
import ModuleList from "../components/admin/ModuleList";
import StudentTable from "../components/admin/StudentTable";
import CouponManager from "../components/admin/CouponManager";
import { getPurchaseAmount, isPaidPurchase, isCouponExpired } from "../utils/payments";
import { sanitizeHtml } from "../utils/sanitizeHtml";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://stock-scorcher-backend.onrender.com";

export default function Admin() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [modules, setModules] = useState([]);
  const [students, setStudents] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [partners, setPartners] = useState([]);
  const [partnersError, setPartnersError] = useState("");
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalsError, setWithdrawalsError] = useState("");
  const [withdrawalActionId, setWithdrawalActionId] = useState(null);
  const [freeClassRequests, setFreeClassRequests] = useState([]);
  const [freeClassError, setFreeClassError] = useState("");
  const [freeClassActionId, setFreeClassActionId] = useState(null);
  const [adminDataErrors, setAdminDataErrors] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  // In-page confirmation modal: native confirm auto-dismiss ho sakta hai,
  // isliye approve/delete jaise action yahi se confirm hote hain.
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const askConfirm = (dialog) => setConfirmDialog(dialog);
  const [search, setSearch] = useState("");

  // Module Form States
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [video, setVideo] = useState("");
  const [pdf, setPdf] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editVideo, setEditVideo] = useState("");
  const [editPdf, setEditPdf] = useState("");
  const [editDay, setEditDay] = useState("");

  // Live Class Form States
  const [liveTitle, setLiveTitle] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [liveDate, setLiveDate] = useState("");
  const [liveTime, setLiveTime] = useState("");
  const [editingLiveId, setEditingLiveId] = useState(null);

  // Direct Upload Blog Form States
  const [blogTitle, setBlogTitle] = useState("");
  const [blogDesc, setBlogDesc] = useState(""); 
  const [blogCategory, setBlogCategory] = useState("");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogMetaDescription, setBlogMetaDescription] = useState("");
  const [blogImage, setBlogImage] = useState(null); // Changed to hold File object
  const [blogVideo, setBlogVideo] = useState(null); // Changed to hold File object
  const [isPublishing, setIsPublishing] = useState(false); // 🔥 Added loading state
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [existingBlogImage, setExistingBlogImage] = useState("");
  const [existingBlogVideo, setExistingBlogVideo] = useState("");
  
  const editor = useRef(null);

  // Jodit Editor Config (Dark Mode Styling)
  const joditConfig = {
    readonly: false,
    theme: "dark",
    placeholder: "Write your detailed market analysis here... (Use bold, links, lists etc.)",
    style: {
      background: "#000000",
      color: "#ffffff",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      borderRadius: "0.75rem",
    },
    buttons: [
      "bold", "italic", "underline", "|", 
      "ul", "ol", "|", 
      "font", "fontsize", "brush", "paragraph", "|",
      "image", "link", "|", 
      "align", "undo", "redo"
    ],
  };

  // Coupon Form States
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState("percentage");
  const [couponDiscount, setCouponDiscount] = useState("");
  const [couponMinAmount, setCouponMinAmount] = useState("");
  const [couponMaxUses, setCouponMaxUses] = useState("");
  const [couponExpiry, setCouponExpiry] = useState("");
  const [couponStatus, setCouponStatus] = useState(true);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/login");
        return;
      }

      if (user.email !== "stockscorcher@gmail.com") {
        alert("Access Denied");
        navigate("/dashboard");
        return;
      }

      await loadDashboard();
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loadDashboard = async () => {
    // Har section independent load hota hai: ek collection permission/network
    // se fail ho to baaki students/modules/blogs blank nahi honge, aur error
    // screen par dikhega (pehle ek hi try/catch tha, purchases fail hote hi
    // coupons/liveClasses/blogs/backend sab ruk jate the aur admin 0 dikhata tha).
    const errors = [];
    const loadSection = async (label, fn) => {
      try {
        await fn();
      } catch (err) {
        console.error(label, err);
        errors.push(`${label}: ${err?.code || err?.message || "load failed"}`);
      }
    };
    const docsOf = (snap) => snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const blogTime = (b) => {
      const raw = b?.createdAt;
      if (typeof raw?.toMillis === "function") return raw.toMillis();
      if (typeof raw?.seconds === "number") return raw.seconds * 1000;
      const parsed = raw ? new Date(raw).getTime() : 0;
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    await loadSection("Modules", async () => {
      const moduleData = docsOf(await getDocs(collection(db, "modules")));
      moduleData.sort((a, b) => { const dayA = Number(a.day) || Number.MAX_SAFE_INTEGER; const dayB = Number(b.day) || Number.MAX_SAFE_INTEGER; if (dayA !== dayB) return dayA - dayB; return String(a.title || "").localeCompare(String(b.title || "")); });
      setModules(moduleData);
    });

    await loadSection("Students/Purchases", async () => {
      const purchaseData = docsOf(await getDocs(collection(db, "purchases")));
      setStudents(purchaseData);
      // Only completed payments count as revenue; pending orders are excluded.
      const revenue = purchaseData
        .filter(isPaidPurchase)
        .reduce((sum, item) => sum + getPurchaseAmount(item), 0);
      setTotalRevenue(revenue);
    });

    await loadSection("Coupons", async () => {
      setCoupons(docsOf(await getDocs(collection(db, "coupons"))));
    });

    await loadSection("Live Classes", async () => {
      const liveData = docsOf(await getDocs(collection(db, "liveClasses")));
      liveData.sort((a, b) => `${a.date || ""} ${a.time || ""}`.localeCompare(`${b.date || ""} ${b.time || ""}`));
      setLiveClasses(liveData);
    });

    await loadSection("Blogs", async () => {
      const sortedBlogs = docsOf(await getDocs(collection(db, "blogs")))
        .sort((a, b) => blogTime(b) - blogTime(a));
      setBlogs(sortedBlogs);
    });

    // Backend sections bhi alag-alag: partners fail ho to free-class requests
    // phir bhi load hongi.
    let token = null;
    await loadSection("Backend login token", async () => {
      token = await auth.currentUser.getIdToken();
    });
    if (token) {
      const authHeaders = { headers: { Authorization: `Bearer ${token}` } };
      await loadSection("Partners", async () => {
        const res = await axios.get(`${API_BASE_URL}/api/admin/partners`, authHeaders);
        setPartners(Array.isArray(res.data) ? res.data : []);
        setPartnersError("");
      });
      await loadSection("Withdrawals", async () => {
        const wRes = await axios.get(`${API_BASE_URL}/api/admin/withdrawals`, authHeaders);
        setWithdrawals(Array.isArray(wRes.data) ? wRes.data : []);
        setWithdrawalsError("");
      });
      await loadSection("Free Class Requests", async () => {
        const fcRes = await axios.get(`${API_BASE_URL}/api/admin/free-class-requests`, authHeaders);
        setFreeClassRequests(Array.isArray(fcRes.data) ? fcRes.data : []);
        setFreeClassError("");
      });
    }

    if (errors.some((e) => e.startsWith("Partners"))) {
      setPartnersError("Partner data load nahi ho paya. Backend connection check karein aur page refresh karein.");
    }
    if (errors.some((e) => e.startsWith("Withdrawals"))) {
      setWithdrawalsError("Withdrawal requests load nahi ho payi. Backend connection check karein aur page refresh karein.");
    }
    if (errors.some((e) => e.startsWith("Free Class Requests"))) {
      setFreeClassError("Free class requests load nahi ho payi. Backend connection check karein aur page refresh karein.");
    }
    setAdminDataErrors(errors);
  };

  const handlePartnerUpdate = async (partnerDocId, newStatus, newPercent) => {
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.post(`${API_BASE_URL}/api/admin/approve-partner`, {
        partnerId: partnerDocId, 
        status: newStatus, 
        commissionPercentage: newPercent
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setPartners(prev => prev.map(p => p.id === partnerDocId ? { ...p, status: newStatus, commissionPercentage: newPercent } : p));
      alert(`Partner details updated successfully!`);
    } catch (err) {
      alert("Failed to update partner via API.");
    }
  };

  const handleWithdrawalAction = (withdrawal, action) => {
    const amount = Number(withdrawal.amount) || 0;
    const who = withdrawal.partnerName || withdrawal.name || withdrawal.partnerCode || "partner";
    askConfirm({
      title: action === "paid" ? "Withdrawal Paid Mark Karein?" : "Withdrawal Reject Karein?",
      message: action === "paid"
        ? `${who} ko ₹${amount.toLocaleString()} UPI par bhej diya hai? "Mark Paid" karne ke baad ye request band ho jayegi.`
        : `${who} ki ₹${amount.toLocaleString()} withdrawal request reject karein? Amount partner ke wallet me wapas chala jayega.`,
      confirmLabel: action === "paid" ? "Haan, Mark Paid" : "Haan, Reject Karo",
      danger: action !== "paid",
      onConfirm: () => doWithdrawalAction(withdrawal, action),
    });
  };

  const doWithdrawalAction = async (withdrawal, action) => {
    setWithdrawalActionId(withdrawal.id);
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.post(`${API_BASE_URL}/api/admin/withdrawal-action`, {
        withdrawalId: withdrawal.id,
        action,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setWithdrawals(prev => prev.map(w => w.id === withdrawal.id ? { ...w, status: action } : w));
      if (action === "rejected") {
        // Wallet refund hua hai — partner table bhi taaza kar lo.
        loadDashboard();
      }
      alert(action === "paid" ? "Withdrawal paid mark ho gaya." : "Withdrawal reject ho gaya, amount wallet me wapas gaya.");
    } catch (err) {
      alert(err.response?.data?.error || "Withdrawal action fail ho gaya. Dobara try karein.");
    } finally {
      setWithdrawalActionId(null);
    }
  };

  const handleFreeClassAction = (request, action) => {
    const who = request.name || request.email || "student";
    askConfirm({
      title: action === "approved" ? "Free Classes Approve Karein?" : "Request Reject Karein?",
      message: action === "approved"
        ? `${who} (${request.email || ""}) ko Day 1–3 free classes ka access dein?`
        : `${who} (${request.email || ""}) ki free class request reject karein?`,
      confirmLabel: action === "approved" ? "Haan, Approve Karo" : "Haan, Reject Karo",
      danger: action !== "approved",
      onConfirm: () => doFreeClassAction(request, action),
    });
  };

  const doFreeClassAction = async (request, action) => {
    setFreeClassActionId(request.id);
    try {
      const token = await auth.currentUser.getIdToken();
      await axios.post(`${API_BASE_URL}/api/admin/free-class-action`, {
        requestId: request.id,
        action,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setFreeClassRequests(prev => prev.map(r => r.id === request.id ? { ...r, status: action } : r));
      alert(action === "approved" ? "Free class access approve ho gaya." : "Free class request reject ho gayi.");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || "Action fail ho gaya. Dobara try karein.");
    } finally {
      setFreeClassActionId(null);
    }
  };

  const handleAddModule = async () => {
    if (!title || !video || !day) {
      alert("Please fill all required fields");
      return;
    }

    let videoLink = video;
    if (video.includes("watch?v=")) {
      const id = video.split("watch?v=")[1].split("&")[0];
      videoLink = `https://www.youtube.com/embed/${id}`;
    } else if (video.includes("youtu.be/")) {
      const id = video.split("youtu.be/")[1].split("?")[0];
      videoLink = `https://www.youtube.com/embed/${id}`;
    }

    await addDoc(collection(db, "modules"), {
      day: Number(day),
      title,
      video: videoLink,
      pdf,
      createdAt: new Date(),
    });

    setDay(""); setTitle(""); setVideo(""); setPdf(""); loadDashboard();
    alert("Module published successfully!");
  };

  const handleDelete = (id) => {
    askConfirm({
      title: "Module Delete Karein?",
      message: "Ye module hamesha ke liye delete ho jayega. Pakka delete karna hai?",
      confirmLabel: "Haan, Delete Karo",
      danger: true,
      onConfirm: async () => { await deleteDoc(doc(db, "modules", id)); loadDashboard(); },
    });
  };

  const handleEdit = async () => {
    if (!editTitle.trim() || !editVideo.trim()) {
      alert("Module title and video link cannot be empty");
      return;
    }
    // Never blank the day number: keep the saved value if the field is cleared.
    const currentModule = modules.find((m) => m.id === editingId);
    const parsedDay = Number(editDay);
    const safeDay = Number.isFinite(parsedDay) && parsedDay > 0 ? parsedDay : Number(currentModule?.day) || 0;
    let videoLink = editVideo;
    if (editVideo.includes("watch?v=")) {
      const id = editVideo.split("watch?v=")[1].split("&")[0];
      videoLink = `https://www.youtube.com/embed/${id}`;
    } else if (editVideo.includes("youtu.be/")) {
      const id = editVideo.split("youtu.be/")[1].split("?")[0];
      videoLink = `https://www.youtube.com/embed/${id}`;
    }

    await updateDoc(doc(db, "modules", editingId), {
      day: safeDay, title: editTitle.trim(), video: videoLink, pdf: editPdf,
    });

    setEditingId(null); setEditTitle(""); setEditVideo(""); setEditPdf(""); setEditDay(""); loadDashboard();
    alert("Module updated successfully!");
  };

  const resetLiveForm = () => {
    setLiveTitle(""); setLiveLink(""); setLiveDate(""); setLiveTime(""); setEditingLiveId(null);
  };

  const handleAddLiveClass = async () => {
    if (!liveTitle.trim() || !liveLink.trim() || !liveDate || !liveTime) { alert("Please fill all live class details"); return; }
    try {
      if (editingLiveId) {
        await updateDoc(doc(db, "liveClasses", editingLiveId), {
          title: liveTitle.trim(), link: liveLink.trim(), date: liveDate, time: liveTime, updatedAt: new Date(),
        });
        alert("Live Class Updated Successfully!");
      } else {
        await addDoc(collection(db, "liveClasses"), { title: liveTitle.trim(), link: liveLink.trim(), date: liveDate, time: liveTime, createdAt: new Date() });
        alert("Live Class Scheduled Successfully!");
      }
      resetLiveForm(); loadDashboard();
    } catch (err) { alert("Failed to save live class"); }
  };

  const startEditLiveClass = (item) => {
    setEditingLiveId(item.id);
    setLiveTitle(item.title || "");
    setLiveLink(item.link || "");
    setLiveDate(item.date || "");
    setLiveTime(item.time || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteLiveClass = (id) => {
    askConfirm({
      title: "Live Class Delete Karein?",
      message: "Ye live class hamesha ke liye delete ho jayegi. Pakka delete karna hai?",
      confirmLabel: "Haan, Delete Karo",
      danger: true,
      onConfirm: async () => { await deleteDoc(doc(db, "liveClasses", id)); loadDashboard(); },
    });
  };


  // 🔥 UPDATED: Now saves the actual File object to state instead of base64 string
  const handleImageUpload = (e) => { 
    const file = e.target.files[0]; 
    if (file) setBlogImage(file); 
  };
  
  const handleVideoUpload = (e) => { 
    const file = e.target.files[0]; 
    if (file) setBlogVideo(file); 
  };

  // 🔥 UPDATED: Secure, production-ready publish function
  const handleAddBlog = async () => {
    if (!blogTitle || !blogDesc || blogDesc.trim() === "<p><br></p>") { 
      alert("Please fill blog title and article content."); 
      return; 
    }
    
    setIsPublishing(true); // Lock the button

    try {
      const storage = getStorage();
      // When editing, keep the already-uploaded media unless a new file is chosen.
      let finalImageUrl = editingBlogId ? existingBlogImage : "";
      let finalVideoUrl = editingBlogId ? existingBlogVideo : "";

      // 1. Upload Banner Image if exists
      if (blogImage) {
        const imageRef = ref(storage, `blogs/images/${Date.now()}_${blogImage.name}`);
        await uploadBytes(imageRef, blogImage);
        finalImageUrl = await getDownloadURL(imageRef);
      }

      // 2. Upload Video if exists (Optional)
      if (blogVideo) {
        const videoRef = ref(storage, `blogs/videos/${Date.now()}_${blogVideo.name}`);
        await uploadBytes(videoRef, blogVideo);
        finalVideoUrl = await getDownloadURL(videoRef);
      }

      // 3. Save to Firestore DB (update in place when editing)
      if (editingBlogId) {
        await updateDoc(doc(db, "blogs", editingBlogId), {
          title: blogTitle,
          description: blogDesc,
          category: blogCategory || "General",
          excerpt: blogExcerpt.trim(),
          metaDescription: blogMetaDescription.trim().slice(0, 160),
          image: finalImageUrl,
          videoUrl: finalVideoUrl,
          updatedAt: new Date(),
        });
        alert("Article updated successfully!");
      } else {
        await addDoc(collection(db, "blogs"), {
          title: blogTitle,
          description: blogDesc,
          category: blogCategory || "General",
          excerpt: blogExcerpt.trim(),
          metaDescription: blogMetaDescription.trim().slice(0, 160),
          image: finalImageUrl,
          videoUrl: finalVideoUrl,
          createdAt: new Date(),
        });
        alert("Blog Published Successfully!");
      }
      
      // Reset form
      setBlogTitle(""); 
      setBlogDesc(""); 
      setBlogCategory("");
      setBlogExcerpt("");
      setBlogMetaDescription("");
      setBlogImage(null);
      setBlogVideo(null);
      setEditingBlogId(null);
      setExistingBlogImage("");
      setExistingBlogVideo("");
      
      // Reset file input UI manually
      const fileInputs = document.querySelectorAll('input[type="file"]');
      fileInputs.forEach(input => input.value = "");

      // Refresh list
      loadDashboard(); 

    } catch (err) { 
      console.error("Firestore Upload Error:", err);
      // 🔥 Now shows EXACT error to the admin
      alert(`Failed to publish blog: ${err.message}`); 
    } finally {
      setIsPublishing(false); // Unlock the button
    }
  };

  const startEditBlog = (blog) => {
    setEditingBlogId(blog.id);
    setBlogTitle(blog.title || "");
    setBlogDesc(blog.description || "");
    setBlogCategory(blog.category || "");
    setBlogExcerpt(blog.excerpt || "");
    setBlogMetaDescription(blog.metaDescription || "");
    setBlogImage(null);
    setBlogVideo(null);
    setExistingBlogImage(blog.image || "");
    setExistingBlogVideo(blog.videoUrl || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditBlog = () => {
    setEditingBlogId(null);
    setBlogTitle("");
    setBlogDesc("");
    setBlogCategory("");
    setBlogExcerpt("");
    setBlogMetaDescription("");
    setBlogImage(null);
    setBlogVideo(null);
    setExistingBlogImage("");
    setExistingBlogVideo("");
  };

  const handleDeleteBlog = (id) => {
    askConfirm({
      title: "Article Delete Karein?",
      message: "Ye article delete ho jayega. (Note: Media files storage me rahengi taaki purane links na tootein)",
      confirmLabel: "Haan, Delete Karo",
      danger: true,
      onConfirm: async () => { await deleteDoc(doc(db, "blogs", id)); loadDashboard(); },
    });
  };

  const handleAddCoupon = async () => {
    try {
      if (!couponCode || !couponDiscount || !couponExpiry) { alert("Fill all required fields"); return; }
      const normalizedCode = couponCode.trim().toUpperCase();
      if (coupons.some((c) => String(c.code || "").toUpperCase() === normalizedCode)) {
        alert(`Coupon code "${normalizedCode}" already exists. Please use a different code.`);
        return;
      }
      if (couponType === "percentage" && (Number(couponDiscount) <= 0 || Number(couponDiscount) > 100)) {
        alert("Percentage discount must be between 1 and 100");
        return;
      }
      if (isCouponExpired({ expiryDate: couponExpiry })) {
        alert("Expiry date is already in the past. Please choose a future date.");
        return;
      }
      await addDoc(collection(db, "coupons"), { code: normalizedCode, type: couponType, discount: Number(couponDiscount), minAmount: Number(couponMinAmount || 0), maxUses: Number(couponMaxUses || 0), usedCount: 0, expiryDate: couponExpiry, active: couponStatus, createdAt: new Date() });
      alert("Coupon Added");
      setCouponCode(""); setCouponDiscount(""); setCouponMinAmount(""); setCouponMaxUses(""); setCouponExpiry(""); setCouponStatus(true); loadDashboard();
    } catch (err) { alert(err.message); }
  };

  const handleDeleteCoupon = (id) => {
    askConfirm({
      title: "Coupon Delete Karein?",
      message: "Ye coupon hamesha ke liye delete ho jayega. Pakka delete karna hai?",
      confirmLabel: "Haan, Delete Karo",
      danger: true,
      onConfirm: async () => { await deleteDoc(doc(db, "coupons", id)); loadDashboard(); },
    });
  };
  const handleToggleCoupon = async (id, status) => { await updateDoc(doc(db, "coupons", id), { active: !status }); loadDashboard(); };
  const handleUpdateCoupon = async (coupon) => {
    const normalizedCode = String(coupon.code || "").trim().toUpperCase();
    if (coupons.some((c) => c.id !== coupon.id && String(c.code || "").toUpperCase() === normalizedCode)) {
      alert(`Coupon code "${normalizedCode}" already exists. Please use a different code.`);
      return;
    }
    await updateDoc(doc(db, "coupons", coupon.id), { code: normalizedCode, type: coupon.type, discount: Number(coupon.discount), minAmount: Number(coupon.minAmount), maxUses: Number(coupon.maxUses), expiryDate: coupon.expiryDate, active: coupon.active }); loadDashboard(); alert("Coupon updated successfully!"); };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-yellow-400 text-2xl font-black uppercase tracking-wider">
        Loading Admin Command Center...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex">
      {mobileOpen && (
        <div onClick={() => setMobileOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden" />
      )}

      <div className={`fixed lg:static top-0 left-0 z-50 h-screen transform transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <AdminSidebar active={active} setActive={(value) => { setActive(value); setMobileOpen(false); }} handleLogout={handleLogout} badges={{ freeClasses: freeClassRequests.filter(r => r.status === "pending").length }} />
      </div>

      <div className="flex-1 min-w-0">
        <AdminTopbar user={auth.currentUser} handleLogout={handleLogout} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

        <div className="p-4 md:p-6 lg:p-8">
          {adminDataErrors.length > 0 && (
            <div className="mb-6 bg-red-500/10 border border-red-500/40 text-red-300 text-xs font-bold rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>⚠️ Kuch admin data load nahi hua — data delete nahi hai, permission/connection issue hai:</span>
                <button onClick={loadDashboard} className="bg-red-500 text-white px-4 py-2 rounded-xl font-black uppercase tracking-wider hover:bg-red-400 transition-colors cursor-pointer">
                  Dobara Load Karo
                </button>
              </div>
              <ul className="mt-2 list-disc pl-5 font-normal">
                {adminDataErrors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </div>
          )}
          {active === "dashboard" && (
            <>
              <div className="mb-6 flex justify-between items-center bg-zinc-950 border border-yellow-500/30 p-4 rounded-2xl shadow-lg">
                <div>
                  <h3 className="text-lg font-black text-white uppercase">Growth Partner Network</h3>
                  <p className="text-xs text-zinc-400">Approve partners and manage commissions</p>
                </div>
                <button onClick={() => setActive("partners")} className="bg-yellow-400 text-black px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider hover:bg-yellow-300 transition-colors shadow-[0_0_15px_rgba(250,204,21,0.3)] cursor-pointer">
                  🌟 Manage Partners
                </button>
              </div>

              <StatsCards students={students} modules={modules} totalRevenue={totalRevenue} />
              <DashboardCharts students={students} modules={modules} totalRevenue={totalRevenue} />
              <div className="grid lg:grid-cols-2 gap-6 mt-8">
                <RecentPayments students={students} />
                <RecentActivity students={students} modules={modules} />
              </div>
            </>
          )}

          {active === "partners" && (
            <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 shadow-2xl min-h-screen">
              <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-6">
                <div>
                  <h1 className="text-3xl font-bold">Partner <span className="text-yellow-400">Management</span></h1>
                  <p className="text-zinc-400 mt-1">Approve partner applications and control % commissions.</p>
                </div>
                <div className="bg-black border border-white/10 px-4 py-2 rounded-xl flex gap-4 text-xs font-bold">
                  <div>Total: <span className="text-yellow-400">{partners.length}</span></div>
                  <div>Pending: <span className="text-orange-400">{partners.filter(p => p.status === 'pending').length}</span></div>
                  <div>Commission Earned: <span className="text-yellow-400">₹{partners.reduce((sum, p) => sum + (Number(p.totalEarned) || 0), 0).toLocaleString()}</span></div>
                </div>
              </div>

              {partnersError && <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded-xl p-4">{partnersError}</div>}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-black text-zinc-400 text-xs uppercase tracking-wider border-b border-white/10">
                      <th className="p-4 font-semibold">Partner Details</th>
                      <th className="p-4 font-semibold">Performance</th>
                      <th className="p-4 font-semibold">Status</th>
                      <th className="p-4 font-semibold">Commission (%)</th>
                      <th className="p-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {partners.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-zinc-500">No partner applications found.</td>
                      </tr>
                    ) : (
                      partners.map((partner) => (
                        <tr key={partner.id || partner.partnerId} className="hover:bg-black/40 transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-white">{partner.personalInfo?.name || "Partner"}</div>
                            <div className="text-xs text-yellow-400 font-mono mt-0.5">{partner.partnerId}</div>
                            <div className="text-xs text-zinc-500">{partner.email}</div>
                            {partner.partnerId && <div className="text-[10px] text-zinc-500 font-mono break-all">stockscorcher.com/?ref={partner.partnerId}</div>}
                          </td>
                          <td className="p-4">
                            <div className="text-xs">Sales: <span className="text-yellow-400 font-bold">{partner.totalSalesCount || 0}</span></div>
                            <div className="text-[10px] text-zinc-500">₹{(partner.totalEarned || 0).toLocaleString()} earned • ₹{(partner.walletBalance || 0).toLocaleString()} wallet</div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider 
                              ${partner.status === 'approved' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 
                                partner.status === 'pending' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 
                                'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
                              {partner.status || 'pending'}
                            </span>
                          </td>
                          
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <input 
                                type="number" 
                                id={`comm-${partner.id || partner.partnerId}`}
                                defaultValue={partner.commissionPercentage || 30}
                                className="bg-black border border-white/10 text-white text-xs rounded-lg p-2 w-16 text-center focus:border-yellow-400 outline-none font-bold"
                              />
                              <span className="text-zinc-500 text-xs font-bold">%</span>
                              <button 
                                onClick={() => {
                                  const val = document.getElementById(`comm-${partner.id || partner.partnerId}`).value;
                                  handlePartnerUpdate(partner.id || partner.partnerId, partner.status, Number(val));
                                }}
                                className="bg-yellow-400/10 text-yellow-400 hover:bg-yellow-400 hover:text-black border border-yellow-400/30 px-2 py-1.5 rounded text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                            <div className="text-[10px] text-zinc-500 mt-1">Set Custom %</div>
                          </td>

                          <td className="p-4 text-right flex flex-col gap-2 justify-end">
                            {partner.status !== 'approved' && (
                              <button 
                                onClick={() => handlePartnerUpdate(partner.id || partner.partnerId, 'approved', partner.commissionPercentage || 30)}
                                className="bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-black border border-green-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {partner.status !== 'rejected' && (
                              <button 
                                onClick={() => handlePartnerUpdate(partner.id || partner.partnerId, 'rejected', partner.commissionPercentage || 30)}
                                className="bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-10 border-t border-white/10 pt-8">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold">Withdrawal <span className="text-yellow-400">Requests</span></h2>
                  <div className="bg-black border border-white/10 px-4 py-2 rounded-xl flex gap-4 text-xs font-bold">
                    <div>Pending: <span className="text-orange-400">{withdrawals.filter(w => String(w.status || "pending").toLowerCase() === "pending").length}</span></div>
                    <div>Pending Amount: <span className="text-yellow-400">₹{withdrawals.filter(w => String(w.status || "pending").toLowerCase() === "pending").reduce((sum, w) => sum + (Number(w.amount) || 0), 0).toLocaleString()}</span></div>
                  </div>
                </div>
                <p className="text-zinc-400 text-sm mb-6">Partner UPI par paisa bhejne ke baad "Mark Paid" karein. Reject karne par amount partner ke wallet me apne aap wapas chala jayega. Minimum withdrawal ₹500 hai.</p>
                {withdrawalsError && <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded-xl p-4">{withdrawalsError}</div>}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-black text-zinc-400 text-xs uppercase tracking-wider border-b border-white/10">
                        <th className="p-4 font-semibold">Partner</th>
                        <th className="p-4 font-semibold">Amount</th>
                        <th className="p-4 font-semibold">Payout UPI</th>
                        <th className="p-4 font-semibold">Date</th>
                        <th className="p-4 font-semibold">Status</th>
                        <th className="p-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-sm">
                      {withdrawals.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-8 text-center text-zinc-500">Abhi tak koi withdrawal request nahi hai.</td>
                        </tr>
                      ) : (
                        withdrawals.map((w) => {
                          const status = String(w.status || "pending").toLowerCase();
                          const date = w.requestedAt ? new Date(w.requestedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
                          return (
                            <tr key={w.id} className="hover:bg-black/40 transition-colors">
                              <td className="p-4">
                                <div className="font-bold text-white">{w.partnerName || w.name || "Partner"}</div>
                                <div className="text-xs text-yellow-400 font-mono mt-0.5">{w.partnerCode || ""}</div>
                                <div className="text-xs text-zinc-500">{w.partnerEmail || w.email || ""}</div>
                              </td>
                              <td className="p-4 font-black text-yellow-400">₹{(Number(w.amount) || 0).toLocaleString()}</td>
                              <td className="p-4 text-xs font-mono text-zinc-300 break-all">{w.payoutDetails?.upiId || w.paymentMethod || "—"}</td>
                              <td className="p-4 text-xs text-zinc-400">{date}</td>
                              <td className="p-4">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${status === "paid" ? "bg-green-500/20 text-green-400 border border-green-500/30" : status === "rejected" ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-orange-500/20 text-orange-400 border border-orange-500/30"}`}>
                                  {status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                {status === "pending" ? (
                                  <div className="flex flex-col gap-2 items-end">
                                    <button
                                      disabled={withdrawalActionId === w.id}
                                      onClick={() => handleWithdrawalAction(w, "paid")}
                                      className="bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-black disabled:opacity-50 border border-green-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      {withdrawalActionId === w.id ? "Working..." : "Mark Paid"}
                                    </button>
                                    <button
                                      disabled={withdrawalActionId === w.id}
                                      onClick={() => handleWithdrawalAction(w, "rejected")}
                                      className="bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white disabled:opacity-50 border border-red-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                    >
                                      Reject + Refund
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-zinc-600 font-bold uppercase">Done</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {active === "modules" && (
            <>
              <AddModule day={day} setDay={setDay} title={title} setTitle={setTitle} video={video} setVideo={setVideo} pdf={pdf} setPdf={setPdf} handleAddModule={handleAddModule} />
              <div className="mt-8">
                <ModuleList modules={modules} editingId={editingId} setEditingId={setEditingId} editTitle={editTitle} setEditTitle={setEditTitle} editVideo={editVideo} setEditVideo={setEditVideo} editPdf={editPdf} setEditPdf={setEditPdf} editDay={editDay} setEditDay={setEditDay} handleEdit={handleEdit} handleDelete={handleDelete} />
              </div>
            </>
          )}

          {active === "live" && (
            <div className="space-y-8">
              <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl">
                <h2 className="text-2xl font-black text-yellow-400 uppercase tracking-wider mb-6">{editingLiveId ? "✏️ Edit Live Class" : "🔴 Schedule Live Mentorship Class"}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Class Title / Topic</label><input type="text" placeholder="e.g. Weekly Market Analysis & Q&A" value={liveTitle} onChange={(e) => setLiveTitle(e.target.value)} className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none" /></div>
                  <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Meeting / Stream URL</label><input type="text" placeholder="Zoom / YouTube / Meet Link" value={liveLink} onChange={(e) => setLiveLink(e.target.value)} className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none" /></div>
                  <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Date</label><input type="date" value={liveDate} onChange={(e) => setLiveDate(e.target.value)} className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none" /></div>
                  <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Time</label><input type="time" value={liveTime} onChange={(e) => setLiveTime(e.target.value)} className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none" /></div>
                </div>
                <button onClick={handleAddLiveClass} className="mt-6 rounded-xl bg-yellow-400 hover:bg-yellow-300 px-8 py-4 text-xs font-black text-black uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(250,204,21,0.3)] cursor-pointer">{editingLiveId ? "Save Changes" : "Publish Live Class"}</button>
                {editingLiveId && (
                  <button onClick={resetLiveForm} className="mt-6 ml-3 rounded-xl px-8 py-4 text-xs font-black uppercase tracking-wider bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer">Cancel Editing</button>
                )}
              </div>

              <div className="bg-zinc-950 border border-white/10 rounded-[2rem] p-6 sm:p-8">
                <h3 className="text-xl font-black text-white uppercase tracking-wider mb-6">Live Sessions</h3>
                {liveClasses.length === 0 ? <p className="text-zinc-500 text-sm">No live classes scheduled right now.</p> : (
                  <div className="space-y-4">
                    {liveClasses.map((item) => {
                      const sessionAt = new Date(`${item.date}T${item.time || "00:00"}`);
                      const isPast = !Number.isNaN(sessionAt.getTime()) && sessionAt < new Date();
                      return (
                      <div key={item.id} className={`flex flex-col sm:flex-row items-start sm:items-center justify-between bg-zinc-900 border border-white/10 p-5 rounded-2xl gap-4 ${isPast ? "opacity-60" : ""}`}>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-extrabold text-white text-base">{item.title}</h4>
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${isPast ? "bg-zinc-700/40 text-zinc-300 border border-zinc-500/30" : "bg-green-500/20 text-green-400 border border-green-500/30"}`}>{isPast ? "Completed" : "Upcoming"}</span>
                          </div>
                          <p className="text-xs text-yellow-400 mt-1 font-bold">📅 {item.date} | ⏰ {item.time}</p>
                          <a href={item.link} target="_blank" rel="noreferrer" className="text-xs text-blue-400 underline mt-1 block">{item.link}</a>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => startEditLiveClass(item)} className="rounded-xl bg-yellow-400 hover:bg-yellow-300 px-4 py-2 text-xs font-black text-black transition-all cursor-pointer">Edit</button>
                          <button onClick={() => handleDeleteLiveClass(item.id)} className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-500 hover:text-white transition-all cursor-pointer">Delete Session</button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {active === "blogs" && (
            <div className="space-y-8">
              <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                <h2 className="text-2xl sm:text-3xl font-black text-yellow-400 uppercase tracking-wider mb-2">{editingBlogId ? "✏️ Edit Article" : "✍️ Direct Upload Blog & Media Hub"}</h2>
                <p className="text-zinc-400 text-xs sm:text-sm font-light mb-6">Create rich content, type your custom category and upload media.</p>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Article Title</label><input type="text" placeholder="e.g. Today's Market Analysis" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none" /></div>
                    <div><label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Custom Category</label><input type="text" placeholder="e.g. BankNifty / Crypto / Strategy" value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none uppercase font-bold" /></div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Short Excerpt (shown on blog cards)</label>
                    <textarea rows="2" maxLength="220" placeholder="One or two lines summarizing the article for readers..." value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none resize-none" />
                    <p className="text-[10px] text-zinc-500 mt-1 font-semibold">{blogExcerpt.length}/220 characters</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">SEO Meta Description (Google / WhatsApp preview)</label>
                    <textarea rows="2" maxLength="160" placeholder="e.g. Learn support, resistance and false breakouts in simple Hindi + English. Educational guide by Stock Scorcher." value={blogMetaDescription} onChange={(e) => setBlogMetaDescription(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-400 outline-none resize-none" />
                    <p className="text-[10px] text-zinc-500 mt-1 font-semibold">{blogMetaDescription.length}/160 characters — leave blank to auto-generate from the article.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Upload Photo / Banner</label>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-black file:bg-yellow-400 file:text-black hover:file:bg-yellow-300 cursor-pointer" />
                      {blogImage && <p className="text-[10px] text-green-400 mt-1 font-bold">✓ Image Selected: {blogImage.name}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Upload Video (Optional)</label>
                      <input type="file" accept="video/*" onChange={handleVideoUpload} className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-black file:bg-blue-500 file:text-white hover:file:bg-blue-400 cursor-pointer" />
                      {blogVideo && <p className="text-[10px] text-blue-400 mt-1 font-bold">✓ Video Selected: {blogVideo.name}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Full Article Content (Rich Text)</label>
                    <div className="text-black jodit-dark-wrapper">
                      <JoditEditor
                        ref={editor}
                        value={blogDesc}
                        config={joditConfig}
                        onChange={newContent => setBlogDesc(newContent)} // 🔥 CHANGED to onChange to prevent typing race condition
                      />
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleAddBlog} 
                  disabled={isPublishing}
                  className={`mt-6 rounded-xl px-8 py-4 text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(250,204,21,0.3)] 
                    ${isPublishing 
                        ? 'bg-yellow-600 text-zinc-300 cursor-not-allowed' 
                        : 'bg-yellow-400 hover:bg-yellow-300 text-black cursor-pointer active:scale-95'}`}
                >
                  {isPublishing ? "⏳ Saving... Please Wait" : editingBlogId ? "💾 Update Article" : "🚀 Publish Article"}
                </button>
                {editingBlogId && (
                  <button onClick={cancelEditBlog} className="mt-6 ml-3 rounded-xl px-8 py-4 text-xs font-black uppercase tracking-wider bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer">
                    Cancel Editing
                  </button>
                )}
              </div>

              <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                <h3 className="text-xl font-black text-white uppercase tracking-wider mb-6">Published Articles ({blogs.length})</h3>
                {blogs.length === 0 ? <p className="text-zinc-500 text-xs font-light py-8 text-center">No articles published yet. Create your first market insight above!</p> : (
                  <div className="space-y-4">
                    {blogs.map((blog) => (
                      <div key={blog.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-black border border-white/10 p-5 rounded-2xl gap-4 hover:border-yellow-500/30 transition-all">
                        <div className="flex items-start gap-4">
                          {blog.image && <img src={blog.image} alt="Article Thumb" className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0 hidden sm:block" />}
                          <div>
                            <div className="flex items-center gap-2 mb-1"><span className="px-2.5 py-0.5 rounded-full bg-yellow-400/10 text-yellow-400 text-[9px] font-black uppercase tracking-wider">{blog.category || "General"}</span>{blog.videoUrl && <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase">📹 Video Uploaded</span>}</div>
                            <h4 className="font-black text-white text-base tracking-tight">{blog.title}</h4>
                            <div 
                              className="text-xs text-zinc-400 mt-1 line-clamp-2 font-light"
                              dangerouslySetInnerHTML={{ __html: sanitizeHtml(blog.description) }} 
                            />
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => startEditBlog(blog)} className="rounded-xl bg-yellow-400 hover:bg-yellow-300 px-4 py-2.5 text-xs font-black text-black transition-all cursor-pointer">Edit Article</button>
                          <button onClick={() => handleDeleteBlog(blog.id)} className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-xs font-bold text-red-400 hover:bg-red-500 hover:text-white transition-all cursor-pointer">Delete Article</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {active === "freeClasses" && (
            <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 shadow-2xl min-h-screen">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-2 border-b border-white/10 pb-6">
                <div>
                  <h1 className="text-3xl font-bold">Free Class <span className="text-yellow-400">Requests</span></h1>
                  <p className="text-zinc-400 mt-1">Approve karne par student ko Day 1–3 ki free video classes khul jayengi.</p>
                </div>
                <div className="bg-black border border-white/10 px-4 py-2 rounded-xl flex gap-4 text-xs font-bold">
                  <div>Total: <span className="text-yellow-400">{freeClassRequests.length}</span></div>
                  <div>Pending: <span className="text-orange-400">{freeClassRequests.filter(r => r.status === "pending").length}</span></div>
                  <div>Approved: <span className="text-green-400">{freeClassRequests.filter(r => r.status === "approved").length}</span></div>
                </div>
              </div>

              {freeClassError && <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded-xl p-4">{freeClassError}</div>}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-black text-zinc-400 text-xs uppercase tracking-wider border-b border-white/10">
                      <th className="p-4 font-semibold">Student</th>
                      <th className="p-4 font-semibold">Email</th>
                      <th className="p-4 font-semibold">Request Date</th>
                      <th className="p-4 font-semibold">Status</th>
                      <th className="p-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {freeClassRequests.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-zinc-500">Abhi tak koi free class request nahi hai.</td>
                      </tr>
                    ) : (
                      freeClassRequests.map((r) => {
                        const status = String(r.status || "pending").toLowerCase();
                        const reqDate = r.requestedAt?.toDate
                          ? r.requestedAt.toDate()
                          : r.requestedAt
                            ? new Date(r.requestedAt)
                            : null;
                        const dateText = reqDate && !Number.isNaN(reqDate.getTime())
                          ? reqDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                          : "—";
                        return (
                          <tr key={r.id} className="hover:bg-black/40 transition-colors">
                            <td className="p-4 font-bold text-white">{r.name || "Student"}</td>
                            <td className="p-4 text-xs text-zinc-300 break-all">{r.email || "—"}</td>
                            <td className="p-4 text-xs text-zinc-400">{dateText}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${status === "approved" ? "bg-green-500/20 text-green-400 border border-green-500/30" : status === "rejected" ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-orange-500/20 text-orange-400 border border-orange-500/30"}`}>
                                {status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex flex-col gap-2 items-end">
                                {status !== "approved" && (
                                  <button
                                    disabled={freeClassActionId === r.id}
                                    onClick={() => handleFreeClassAction(r, "approved")}
                                    className="bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-black disabled:opacity-50 border border-green-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                  >
                                    {freeClassActionId === r.id ? "Working..." : "Approve"}
                                  </button>
                                )}
                                {status !== "rejected" && (
                                  <button
                                    disabled={freeClassActionId === r.id}
                                    onClick={() => handleFreeClassAction(r, "rejected")}
                                    className="bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white disabled:opacity-50 border border-red-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {active === "students" && <StudentTable students={students} search={search} setSearch={setSearch} />}
          {active === "payments" && <RecentPayments students={students} />}
          {active === "analytics" && <DashboardCharts students={students} modules={modules} totalRevenue={totalRevenue} />}
          {active === "coupons" && <CouponManager coupons={coupons} couponCode={couponCode} setCouponCode={setCouponCode} couponType={couponType} setCouponType={setCouponType} couponDiscount={couponDiscount} setCouponDiscount={setCouponDiscount} couponMinAmount={couponMinAmount} setCouponMinAmount={setCouponMinAmount} couponMaxUses={couponMaxUses} setCouponMaxUses={setCouponMaxUses} couponExpiry={couponExpiry} setCouponExpiry={setCouponExpiry} couponStatus={couponStatus} setCouponStatus={setCouponStatus} handleAddCoupon={handleAddCoupon} handleDeleteCoupon={handleDeleteCoupon} handleToggleCoupon={handleToggleCoupon} handleUpdateCoupon={handleUpdateCoupon} />}

          {active === "settings" && (
            <div className="space-y-6">
              <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                <h2 className="text-2xl sm:text-3xl font-black text-yellow-400 uppercase tracking-wider mb-2">⚙️ Admin Control Settings</h2>
                <p className="text-zinc-400 text-xs sm:text-sm font-light mb-8">Platform ki asli sthiti, data refresh aur backup download.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <h3 className="text-sm font-black text-yellow-400 uppercase tracking-wider mb-3">🔐 Administrator Profile</h3>
                    <div className="space-y-2 text-xs text-zinc-300">
                      <p><span className="text-zinc-500 font-bold uppercase">Role:</span> Super Admin</p>
                      <p><span className="text-zinc-500 font-bold uppercase">Authorized Email:</span> {auth.currentUser?.email || "stockscorcher@gmail.com"}</p>
                      <p><span className="text-zinc-500 font-bold uppercase">Access Status:</span> <span className="text-green-400 font-bold">Securely Authenticated</span></p>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <h3 className="text-sm font-black text-yellow-400 uppercase tracking-wider mb-3">🌐 Platform Status</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between"><span className="text-xs text-zinc-300 font-bold uppercase">Maintenance Mode</span><span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-[10px] font-black uppercase">Live & Online</span></div>
                      <div className="flex items-center justify-between"><span className="text-xs text-zinc-300 font-bold uppercase">Student Registrations</span><span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-black uppercase">Open</span></div>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <h3 className="text-sm font-black text-yellow-400 uppercase tracking-wider mb-3">🔌 Market Data APIs</h3>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between"><span className="text-zinc-300">Charts</span><span className="text-zinc-400 font-bold">TradingView widget (delayed ho sakta hai)</span></div>
                      <div className="flex items-center justify-between"><span className="text-zinc-300">Scanner / News / Portfolio pages</span><span className="text-orange-400 font-bold">Demo sample data</span></div>
                      <div className="flex items-center justify-between"><span className="text-zinc-300">Firebase Firestore DB</span><span className="text-emerald-400 font-bold">{modules.length} modules, {students.length} students loaded</span></div>
                      <div className="flex items-center justify-between"><span className="text-zinc-300">Backend (partners/free classes)</span><span className="text-emerald-400 font-bold">{partnersError || freeClassError ? "Error — section me dekho" : "Data loaded"}</span></div>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
                    <div><h3 className="text-sm font-black text-yellow-400 uppercase tracking-wider mb-3">⚡ Quick System Actions</h3><p className="text-xs text-zinc-400 font-light mb-4">Refresh all active modules, student lists, and coupon data from Firestore database.</p></div>
                    <button onClick={() => { loadDashboard(); alert("Dashboard Data Refreshed Successfully!"); }} className="w-full bg-yellow-400 hover:bg-yellow-300 text-black py-3 rounded-xl font-black text-xs uppercase tracking-wider transition cursor-pointer shadow-[0_0_15px_rgba(250,204,21,0.2)]">🔄 Refresh Dashboard Data</button>
                    <button onClick={() => {
                      const backup = { exportedAt: new Date().toISOString(), modules, students, coupons, liveClasses, blogs, partners, withdrawals, freeClassRequests, totalRevenue };
                      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = "stock-scorcher-backup-" + new Date().toISOString().slice(0, 10) + ".json";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      URL.revokeObjectURL(url);
                    }} className="w-full mt-3 bg-zinc-900 hover:bg-zinc-800 border border-yellow-500/40 text-yellow-400 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition cursor-pointer">⬇️ Poora Data Backup Download (JSON)</button>
                    <p className="text-[11px] text-zinc-500 mt-2">Backup me students ka data bhi hai — file kisi ke saath share mat karna.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {confirmDialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => !confirmBusy && setConfirmDialog(null)}>
          <div className="w-full max-w-md bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-black text-white">{confirmDialog.title}</h3>
            <p className="text-sm text-zinc-400 mt-3 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmDialog(null)} disabled={confirmBusy} className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-white py-3 rounded-xl font-black text-xs uppercase tracking-wider transition cursor-pointer disabled:opacity-50">
                Cancel
              </button>
              <button
                onClick={async () => { setConfirmBusy(true); try { await confirmDialog.onConfirm(); } finally { setConfirmBusy(false); setConfirmDialog(null); } }}
                disabled={confirmBusy}
                className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition cursor-pointer disabled:opacity-50 ${confirmDialog.danger ? "bg-red-500 hover:bg-red-400 text-white" : "bg-yellow-400 hover:bg-yellow-300 text-black shadow-[0_0_15px_rgba(250,204,21,0.3)]"}`}
              >
                {confirmBusy ? "Ho raha hai..." : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .jodit-dark-wrapper .jodit-container {
          background-color: #000000 !important;
          border-color: rgba(255,255,255,0.1) !important;
          color: white !important;
        }
        .jodit-dark-wrapper .jodit-toolbar__box {
          background-color: #121212 !important;
          border-bottom-color: rgba(255,255,255,0.1) !important;
        }
        .jodit-dark-wrapper .jodit-toolbar-button__button {
          filter: invert(1);
        }
        .jodit-dark-wrapper .jodit-wysiwyg {
          background-color: #000000 !important;
          color: white !important;
        }
      `}} />
    </div>
  );
}