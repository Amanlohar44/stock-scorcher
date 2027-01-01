import React from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

const SITE_URL = "https://stockscorcher.com";
const DEFAULT_IMAGE = "https://stockscorcher.com/founder.png";

const ROUTE_META = {
  "/": {
    title: "Stock Scorcher | Practical Trading Education, AI Scanners & Free Risk Tools",
    description:
      "Learn Stock Market, Price Action, Swing Trading, and Risk Management with Stock Scorcher by Aman Lohar. Access 12 free trading calculators, AI market scanners, and structured courses.",
    keywords:
      "Stock Scorcher, Aman Lohar, Stock Market Course India, Position Size Calculator, NSE Brokerage Calculator, Price Action Course, Swing Trading India, AI Stock Scanner",
  },
  "/free-tools": {
    title: "12 Free Trading Tools & Calculators (NSE, F&O, Crypto) | Stock Scorcher",
    description:
      "Use 12 free trading tools with no login: Position Size Calculator, NSE & F&O Brokerage Calculator, Stock Average, Pivot & Fibonacci Finder, Compounding, Auto-Saved Trade Journal, Live Market Sessions & Candlestick Cheat Sheet.",
    keywords:
      "Position Size Calculator India, NSE Brokerage Calculator, F&O Charges Calculator, Stock Average Calculator, Pivot Point Calculator, Fibonacci Retracement Calculator, Free Trade Journal, Candlestick Cheat Sheet",
  },
  "/courses": {
    title: "Stock Market & Price Action Courses India | Stock Scorcher",
    description:
      "Enroll in practical Price Action, Chart Pattern, Swing Trading, and Risk Management courses by Aman Lohar. Structured video modules, PDF study notes, and live doubt sessions.",
    keywords:
      "Stock Market Course India, Price Action Mastery, Swing Trading Course, Technical Analysis Course Hindi English, Aman Lohar Course",
  },
  "/free-preview": {
    title: "Free Preview — Day 1-3 Stock Market Course Syllabus | Stock Scorcher",
    description:
      "Course join karne se pehle Day 1-3 ka free preview dekho: stock market basics, charts & candlesticks, support-resistance aur risk rules. Email se free intro lesson unlock karo. Education only, no tips.",
    keywords:
      "Free Stock Market Course Preview, Stock Market Basics Hindi, Candlestick Basics, Support Resistance Basics, Stock Scorcher Free Preview",
  },
  "/free-classes": {
    title: "Free Classes — Day 1-3 Stock Market Videos | Stock Scorcher",
    description:
      "Login karke email se request bhejo, approval ke baad Day 1-3 ki free stock market classes dekho: basics, charts & candlesticks, support-resistance aur risk rules. Education only, no tips.",
    keywords:
      "Free Stock Market Classes, Free Trading Course Hindi, Stock Market Basics Free, Candlestick Class Free, Stock Scorcher Free Classes",
  },
  "/membership": {
    title: "Pro Membership — AI Market Scanners & Paper Trading | Stock Scorcher",
    description:
      "Unlock AI-assisted market scanners, ₹10,00,000 virtual paper trading terminal, portfolio analytics, custom watchlists, and the Stock Scorcher Pro learner community.",
    keywords:
      "Stock Scorcher Pro Membership, AI Stock Scanner India, Paper Trading Platform India, Trading Community India",
  },
  "/blog": {
    title: "Free Stock Market & Trading Guides Blog | Stock Scorcher",
    description:
      "Read actionable trading guides on the 1% risk rule, support & resistance, false breakouts, swing trading checklists, and market psychology.",
    keywords:
      "Trading Blog India, Price Action Articles, Risk Management Rules, Swing Trading Guide India",
  },
  "/about": {
    title: "About Aman Lohar & Stock Scorcher | Practical Trading Education",
    description:
      "Meet Aman Lohar, Founder of Stock Scorcher. Discover our mission to bring zero-hype, rule-based price action education, risk management, and AI scanners to Indian traders.",
    keywords:
      "Aman Lohar, Stock Scorcher Founder, About Stock Scorcher, Indian Trading Educator",
  },
  "/reviews": {
    title: "Student Reviews & Learner Feedback | Stock Scorcher",
    description:
      "Read learner reviews and student feedback on Stock Scorcher's Price Action courses, risk management modules, and AI market scanners.",
    keywords:
      "Stock Scorcher Reviews, Aman Lohar Course Review, Trading Course Feedback India",
  },
  "/faq": {
    title: "Frequently Asked Questions (FAQ) | Stock Scorcher",
    description:
      "Find clear answers about Stock Scorcher courses, Pro Membership, lifetime access, PDF notes, live doubt sessions, and educational policies.",
    keywords:
      "Stock Scorcher FAQ, Trading Course Questions, Pro Membership Help",
  },
  "/contact": {
    title: "Contact Stock Scorcher Support | Help Desk",
    description:
      "Get in touch with the Stock Scorcher support team for course inquiries, membership assistance, certificate verification, or partner program queries.",
    keywords: "Contact Stock Scorcher, Stock Scorcher Support, Aman Lohar Contact",
  },
  "/verify-certificate": {
    title: "Verify Course Certificate | Stock Scorcher Credentials",
    description:
      "Verify the authenticity of an official Stock Scorcher course completion certificate using its unique Certificate ID.",
    keywords: "Stock Scorcher Certificate Verification, Verify Trading Certificate",
  },
  "/partner/apply": {
    title: "Partner Program (Free Joining, Up to 30% Commission) | Stock Scorcher",
    description:
      "Join the Stock Scorcher Growth Partner Program for free. Share trading education and earn transparent tier commissions: Gold (10%), Silver (20%), and Platinum (30%).",
    keywords:
      "Stock Scorcher Partner Program, Finance Affiliate Program India, Trading Education Referral",
  },
  "/partner/leaderboard": {
    title: "Partner Leaderboard | Stock Scorcher Growth Network",
    description:
      "Explore top-performing educators and creators in the Stock Scorcher Growth Partner Network.",
    keywords: "Stock Scorcher Partner Leaderboard, Top Trading Partners",
  },
  "/privacy-policy": {
    title: "Privacy Policy | Stock Scorcher",
    description:
      "Read how Stock Scorcher collects, secures, and protects your personal and payment data.",
    keywords: "Stock Scorcher Privacy Policy",
  },
  "/terms-conditions": {
    title: "Terms & Conditions & SEBI Disclaimer | Stock Scorcher",
    description:
      "Review Stock Scorcher's Terms of Service, non-SEBI educational disclaimer, course access policy, and limitation of liability.",
    keywords: "Stock Scorcher Terms and Conditions, SEBI Educational Disclaimer",
  },
};

const NOINDEX_PREFIXES = [
  "/admin",
  "/dashboard",
  "/member-dashboard",
  "/member-profile",
  "/partner/dashboard",
  "/paper-trading",
  "/portfolio",
  "/watchlist",
  "/stock-analysis",
  "/stock-scanner",
  "/market-news",
  "/community",
  "/research-vault",
  "/ai-assistant",
  "/login",
  "/signup",
  "/register",
  "/forgot-password",
  "/payment-success",
];

const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Stock Scorcher",
  url: SITE_URL,
  logo: DEFAULT_IMAGE,
  founder: {
    "@type": "Person",
    name: "Aman Lohar",
    jobTitle: "Founder & Trading Educator",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Boheda, Chittorgarh",
    addressRegion: "Rajasthan",
    addressCountry: "IN",
  },
  email: "stockscorcher@gmail.com",
  sameAs: ["https://www.instagram.com/stockscorcher2027", "https://youtube.com/@stockscorcherofficial"],
};

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Stock Scorcher",
  url: SITE_URL,
};

const FREE_TOOLS_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Stock Scorcher Free Trading Toolkit",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "INR",
  },
  description:
    "12 free trading calculators and utilities including Position Size Calculator, NSE & F&O Brokerage Calculator, Stock Average, Pivot & Fibonacci Finder, and Trade Journal.",
};

const COURSES_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Stock Scorcher Trading Courses",
  itemListElement: [
    {
      "@type": "Course",
      position: 1,
      name: "Trading PDF & Cheat Sheets",
      description: "Price action cheat sheets, chart patterns, and risk management templates.",
      provider: { "@type": "Organization", name: "Stock Scorcher", sameAs: SITE_URL },
    },
    {
      "@type": "Course",
      position: 2,
      name: "Stock Scorcher Masterclass",
      description: "Complete recorded price action, chart structure, swing trading, and risk management course.",
      provider: { "@type": "Organization", name: "Stock Scorcher", sameAs: SITE_URL },
    },
    {
      "@type": "Course",
      position: 3,
      name: "Pro Mentorship & Execution",
      description: "Complete masterclass plus weekly live Q&A sessions and structured chart reviews with Aman Lohar.",
      provider: { "@type": "Organization", name: "Stock Scorcher", sameAs: SITE_URL },
    },
  ],
};

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Is Stock Scorcher suitable for beginners?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Our courses start from market fundamentals and step-by-step cover chart patterns, price action, and strict risk management.",
      },
    },
    {
      "@type": "Question",
      name: "Is Stock Scorcher a SEBI-registered investment advisor?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. Stock Scorcher is strictly an educational and technical analysis learning platform. We do not provide buy/sell tips or guaranteed returns.",
      },
    },
    {
      "@type": "Question",
      name: "Are the calculators on Stock Scorcher free to use?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. All 12 tools on our Free Trading Tools page — including Position Size, NSE & F&O Brokerage, Pivot & Fibonacci, and Trade Journal — are 100% free with no login required.",
      },
    },
  ],
};

export default function RouteSEO() {
  const { pathname } = useLocation();
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const isNoIndex = NOINDEX_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(prefix + "/")
  );

  const meta = ROUTE_META[cleanPath] || {
    title: "Stock Scorcher | Practical Trading Education & AI Tools",
    description:
      "Learn structured price action, risk management, and AI-assisted chart scanning with Stock Scorcher by Aman Lohar.",
    keywords: "Stock Scorcher, Aman Lohar, Trading Education India, AI Stock Scanners",
  };

  const canonicalUrl = `${SITE_URL}${cleanPath === "/" ? "/" : cleanPath}`;

  return (
    <Helmet>
      <html lang="en" />
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <meta name="keywords" content={meta.keywords} />
      <meta
        name="robots"
        content={isNoIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}
      />
      {!isNoIndex && <link rel="canonical" href={canonicalUrl} />}

      {/* Open Graph (WhatsApp, Facebook, LinkedIn, Instagram previews) */}
      <meta property="og:site_name" content="Stock Scorcher" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={DEFAULT_IMAGE} />

      {/* Twitter / X Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      <meta name="twitter:image" content={DEFAULT_IMAGE} />

      {/* Structured Data (JSON-LD) */}
      {cleanPath === "/" && (
        <script type="application/ld+json">{JSON.stringify(ORG_SCHEMA)}</script>
      )}
      {cleanPath === "/" && (
        <script type="application/ld+json">{JSON.stringify(WEBSITE_SCHEMA)}</script>
      )}
      {cleanPath === "/free-tools" && (
        <script type="application/ld+json">{JSON.stringify(FREE_TOOLS_SCHEMA)}</script>
      )}
      {cleanPath === "/courses" && (
        <script type="application/ld+json">{JSON.stringify(COURSES_SCHEMA)}</script>
      )}
      {cleanPath === "/faq" && (
        <script type="application/ld+json">{JSON.stringify(FAQ_SCHEMA)}</script>
      )}
    </Helmet>
  );
}
