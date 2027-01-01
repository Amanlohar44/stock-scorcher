import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Star, MessageSquareQuote, CheckCircle2, User, Send, ShieldCheck, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// v2 key: the old "stock_scorcher_reviews" key held seeded/fake reviews
// (e.g. Manish Patel, Amit Verma, Pooja Rathore) that returning visitors
// kept seeing. Ignore and delete the old key entirely; only reviews
// written under v2 are shown.
const REVIEWS_STORAGE_KEY = "stock_scorcher_reviews_v2";
const LEGACY_REVIEWS_STORAGE_KEY = "stock_scorcher_reviews";

export default function Reviews() {
  const defaultReviews = [];

  const [reviews, setReviews] = useState(() => {
    try {
      localStorage.removeItem(LEGACY_REVIEWS_STORAGE_KEY);
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : defaultReviews;
      }
    } catch (e) {
      return defaultReviews;
    }
    return defaultReviews;
  });

  const [formData, setFormData] = useState({
    name: "",
    role: "Pro Member",
    rating: 5,
    comment: ""
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  }, [reviews]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.comment.trim()) return;

    const newReview = {
      id: Date.now(),
      name: formData.name,
      role: formData.role,
      rating: Number(formData.rating),
      comment: formData.comment,
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    };

    setReviews([newReview, ...reviews]);
    setFormData({ name: "", role: "Pro Member", rating: 5, comment: "" });
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  // Calculate Average Rating
  const totalReviewsCount = reviews.length;
  const averageRating = totalReviewsCount
    ? (reviews.reduce((acc, curr) => acc + Number(curr.rating || 0), 0) / totalReviewsCount).toFixed(1)
    : "—";

  return (
    <>
      <Helmet>
        <title>Learner Reviews | Stock Scorcher</title>
        <meta name="description" content="Read learner feedback on Stock Scorcher stock-market education, price action lessons, and risk management modules. Submit your own review." />
              <link rel="canonical" href="https://stockscorcher.com/reviews" />
      </Helmet>

      <div className="relative min-h-screen bg-black text-white pt-28 pb-20 px-6 selection:bg-yellow-400 selection:text-black">
        
        {/* Cinematic Background Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-yellow-500/10 rounded-full blur-[180px] pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10 space-y-16">
          
          {/* Header */}
          <div className="text-center">
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-5 py-2 text-yellow-400 text-xs font-bold uppercase tracking-widest"
            >
              <MessageSquareQuote size={16} /> Community Wall
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white"
            >
              Learner{" "}
              <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
                Feedback
              </span>
            </motion.h1>
            <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-zinc-400 font-light">
              Apna learning experience share karo. Reviews is device par save hote hain — hum nakli naam ya rating nahi dikhate.
            </p>

            {/* Stats Bar */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-8 inline-flex flex-wrap items-center justify-center gap-6 px-8 py-4 rounded-3xl border border-white/10 bg-[#060606] backdrop-blur-xl shadow-xl"
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-yellow-400">{averageRating}</span>
                <div className="flex text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" />
                  ))}
                </div>
              </div>
              <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />
              <div className="text-xs text-zinc-400">
                Based on <strong className="text-white font-bold">{totalReviewsCount} review{totalReviewsCount === 1 ? "" : "s"} is device par</strong>
              </div>
            </motion.div>
          </div>

          {/* Main Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            
            {/* Left: Review Submission Form */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-1 rounded-[2.5rem] border border-white/10 bg-[#060606] p-8 backdrop-blur-xl sticky top-28 shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-white tracking-tight">
                    Add Your Review
                  </h3>
                  <p className="text-xs text-zinc-400">Isi device par save hoga</p>
                </div>
              </div>

              {submitted && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 p-4 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center gap-3 text-yellow-400 text-xs font-bold shadow-lg"
                >
                  <CheckCircle2 size={18} /> Review save ho gaya (is device par).
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rohit Verma"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-yellow-400 transition-colors placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Your Role / Status</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-yellow-400 transition-colors"
                  >
                    <option value="Pro Member">Pro Member</option>
                    <option value="Pro Trader">Pro Trader</option>
                    <option value="Beginner Student">Beginner Student</option>
                    <option value="Course Student">Course Student</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Rating</label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-yellow-400 transition-colors"
                  >
                    <option value="5">⭐⭐⭐⭐⭐ (5/5 - Excellent)</option>
                    <option value="4">⭐⭐⭐⭐ (4/5 - Very Good)</option>
                    <option value="3">⭐⭐⭐ (3/5 - Average)</option>
                    <option value="2">⭐⭐ (2/5 - Below Average)</option>
                    <option value="1">⭐ (1/5 - Poor)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Your Experience *</label>
                  <textarea
                    required
                    rows="4"
                    placeholder="Write how Stock Scorcher helped your trading..."
                    value={formData.comment}
                    onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                    className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-yellow-400 transition-colors placeholder:text-zinc-600 resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm transition-all duration-300 shadow-[0_0_20px_rgba(250,204,21,0.25)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send size={16} /> Review Save Karo
                </button>
              </form>
            </motion.div>

            {/* Right: Reviews List Grid */}
            <div className="lg:col-span-2 space-y-6">
              {reviews.length === 0 && (
                <div className="rounded-[2.5rem] border border-dashed border-white/15 bg-[#060606] p-10 text-center">
                  <p className="text-lg font-extrabold text-white">Abhi koi review nahi hai</p>
                  <p className="mt-2 text-sm text-zinc-400">Pehla honest review tum likho — course me kya accha laga, kya aur behtar ho sakta hai. Individual results alag hote hain; education profit ki guarantee nahi deti.</p>
                </div>
              )}
              <AnimatePresence>
                {reviews.map((rev, index) => (
                  <motion.div
                    key={rev.id || index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    className="rounded-[2.5rem] border border-white/10 bg-[#060606] p-8 backdrop-blur-xl hover:border-yellow-400/40 transition-all duration-300 shadow-xl group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 font-bold uppercase">
                          {rev.name ? rev.name.charAt(0) : <User size={22} />}
                        </div>
                        <div>
                          <h4 className="text-base font-extrabold text-white flex items-center gap-2">
                            {rev.name}
                          </h4>
                          <span className="text-xs font-medium text-yellow-400 bg-yellow-400/10 px-2.5 py-0.5 rounded-full border border-yellow-400/20 mt-1 inline-block">
                            {rev.role}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-zinc-500 font-medium">{rev.date}</span>
                    </div>

                    {/* Stars */}
                    <div className="flex items-center gap-1 mt-5 text-yellow-400">
                      {[...Array(Number(rev.rating) || 5)].map((_, i) => (
                        <Star key={i} size={16} fill="currentColor" />
                      ))}
                    </div>

                    <p className="mt-4 text-sm sm:text-base text-zinc-300 font-light leading-relaxed">
                      "{rev.comment}"
                    </p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

          </div>

        </div>
      </div>
    </>
  );
}