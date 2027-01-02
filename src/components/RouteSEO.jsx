import React from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { CALCULATORS, getCalculator } from "../data/calculators";

const SITE_URL = "https://www.stockscorcher.com";
const DEFAULT_IMAGE = "https://www.stockscorcher.com/og-image.png";
const LOGO_IMAGE = "https://www.stockscorcher.com/logo.png";

const ROUTE_META = {
  "/": {
    title: "Stock Market Course in Hindi — Free Classes & Tools | Stock Scorcher",
    description:
      "Share market seekhein asaan Hindi me: Stock Scorcher by Aman Lohar — 21-day structured course, Day 1-3 free classes, price action, risk management aur free calculators. No tips, no return promises.",
    keywords:
      "stock market course Hindi, share market seekhein, free stock market classes, trading course India, price action course, risk management, Stock Scorcher, Aman Lohar",
  },
  "/store": {
    title: "Digital Store — Ebook + Journal ₹99 & Free Glossary | Stock Scorcher",
    description: "Stock Scorcher digital store: beginner ebook PDF + trading journal template bundle sirf ₹99, free 30-word stock market glossary aur help centre. Education only, no tips.",
    keywords: "stock market ebook Hindi, trading journal template, stock market glossary Hindi, Stock Scorcher store",
  },
  "/help": {
    title: "Help Centre | Stock Scorcher",
    description: "Free classes, ebook, journal, course, payment aur login help ke jawab. Stock Scorcher support.",
    keywords: "Stock Scorcher help, stock market course support",
  },
  "/glossary": {
    title: "Stock Market Glossary in Hinglish | Stock Scorcher",
    description: "30 stock market words asaan Hinglish me: Demat, trend, support, resistance, stop loss, SIP, ETF aur options basics.",
    keywords: "stock market glossary Hindi, trading terms Hinglish, share market words",
  },
  "/free-tools": {
    title: "Free Trading Tools & 20 Calculators (NSE, F&O, Crypto) | Stock Scorcher",
    description:
      "Use free trading tools and 20 calculators with no login: Position Size Calculator, NSE & F&O Brokerage Calculator, Stock Average, Pivot & Fibonacci Finder, Compounding, Auto-Saved Trade Journal, Live Market Sessions & Candlestick Cheat Sheet.",
    keywords:
      "Position Size Calculator India, NSE Brokerage Calculator, F&O Charges Calculator, Stock Average Calculator, Pivot Point Calculator, Fibonacci Retracement Calculator, Free Trade Journal, Candlestick Cheat Sheet",
  },
  "/calculators": {
    title: "20 Free Trading & Investment Calculators | Stock Scorcher",
    description:
      "20 free calculators bina login: position size, SIP, lumpsum, CAGR, brokerage, EMI, FD, tax aur ratios — har calculator ka alag page, formula aur example ke saath. Education only.",
    keywords:
      "free trading calculators India, SIP calculator, position size calculator, brokerage calculator, CAGR calculator, EMI calculator, Stock Scorcher calculators",
  },
  "/courses": {
    title: "21-Day Stock Market Course in Hindi | Stock Scorcher",
    description:
      "21 din ka structured stock market course Hindi+English me: charts, candlesticks, support-resistance, price action, risk management. Video modules, PDF notes, live doubt sessions. Education only.",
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
    title: "Membership — Course Access, Tools & Paper Trading | Stock Scorcher",
    description:
      "Stock Scorcher membership: course access, member dashboard, paper trading practice, watchlist aur learning tools. Education only — no tips, no return promises.",
    keywords:
      "stock market membership India, paper trading practice, trading tools, Stock Scorcher membership",
  },
  "/blog": {
    title: "Stock Market Blog in Hindi — Beginners Guides | Stock Scorcher",
    description:
      "Hindi me stock market seekhein: beginners guide, support-resistance, stop loss, position size, risk management aur trading psychology par asaan articles. Education only.",
    keywords:
      "Trading Blog India, Price Action Articles, Risk Management Rules, Swing Trading Guide India",
  },
  "/about": {
    title: "About Aman Lohar — Stock Scorcher Founder | Stock Market Education",
    description:
      "Aman Lohar, Stock Scorcher ke founder. Mission: bina hype ke asaan Hindi me stock market education — price action, risk management aur discipline. No tips, no return promises.",
    keywords:
      "Aman Lohar, Stock Scorcher Founder, About Stock Scorcher, Indian Trading Educator",
  },
  "/reviews": {
    title: "Student Reviews & Learner Feedback | Stock Scorcher",
    description:
      "Stock Scorcher ke students ke asal reviews padho aur apna honest review likho. Koi nakli rating nahi.",
    keywords:
      "Stock Scorcher Reviews, Aman Lohar Course Review, Trading Course Feedback India",
  },
  "/faq": {
    title: "Frequently Asked Questions (FAQ) | Stock Scorcher",
    description:
      "Stock Scorcher course, free classes, membership, PDF notes aur live doubt sessions ke aam sawalo ke jawab. Tips ya guaranteed return nahi milta — sirf education.",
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
  "/profile",
  "/settings",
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
  "@id": `${SITE_URL}/#organization`,
  name: "Stock Scorcher",
  alternateName: ["StockScorcher", "stockscorcher.com"],
  url: `${SITE_URL}/`,
  logo: { "@type": "ImageObject", url: LOGO_IMAGE, width: 512, height: 512 },
  image: DEFAULT_IMAGE,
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
  "@id": `${SITE_URL}/#website`,
  name: "Stock Scorcher",
  alternateName: ["StockScorcher", "stockscorcher.com"],
  url: `${SITE_URL}/`,
  inLanguage: ["hi-IN", "en-IN"],
  publisher: { "@id": `${SITE_URL}/#organization` },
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
    "20 free trading and investment calculators including Position Size, SIP, CAGR, Brokerage, EMI, FD, Tax and Ratios, plus trade journal, pivot & Fibonacci tools and candlestick cheat sheet.",
};

const COURSES_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Stock Scorcher Stock Market Courses",
  itemListElement: [
    {
      "@type": "Course",
      position: 1,
      name: "21-Day Stock Market Course (Hindi + English)",
      description:
        "Structured 21-module stock market education: basics, charts, candlesticks, support-resistance, price action, risk management and trading discipline. Education only, no tips or return promises.",
      inLanguage: ["hi", "en"],
      provider: { "@type": "EducationalOrganization", name: "Stock Scorcher", sameAs: SITE_URL },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "P21D" },
    },
    {
      "@type": "Course",
      position: 2,
      name: "Free Day 1-3 Stock Market Classes",
      description:
        "Free introductory classes: stock market basics, charts and candlesticks, support-resistance and risk basics. Login karke request bhejo, approval ke baad dekho.",
      inLanguage: ["hi", "en"],
      isAccessibleForFree: true,
      provider: { "@type": "EducationalOrganization", name: "Stock Scorcher", sameAs: SITE_URL },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
    },
  ],
};

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    ["Is this course suitable for beginners?", "Yes. Our course starts from the absolute basics and gradually covers chart patterns, risk management, and market analysis."],
    ["Free classes kaise milti hain?", "Website par login karke Free Classes page se email request bhejo. Approval ke baad Day 1-3 ki free video classes khul jati hain — koi payment nahi lagta."],
    ["Kya aap buy/sell tips ya guaranteed returns dete hain?", "Nahi. Stock Scorcher sirf education hai — hum SEBI-registered investment advisor nahi hain, koi tip, call ya profit ki guarantee nahi dete. Market me risk hota hai."],
    ["Course kis language me hai?", "Lessons simple Hindi + English (Hinglish) me hain, taaki beginners ko concepts aasani se samajh aayein."],
    ["Will I receive PDF notes?", "Yes. Every student gets PDF notes, cheat sheets, and trading resources."],
  ].map(([name, text]) => ({
    "@type": "Question",
    name,
    acceptedAnswer: { "@type": "Answer", text },
  })),
};

export default function RouteSEO() {
  const { pathname } = useLocation();
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const isNoIndex = NOINDEX_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(prefix + "/")
  );

  // Har calculator ka alag SEO page: /calculators/<slug>
  const calcSlug = cleanPath.startsWith("/calculators/")
    ? cleanPath.slice("/calculators/".length)
    : null;
  const calcTool = calcSlug ? getCalculator(calcSlug) : null;

  const meta = calcTool
    ? {
        title: `${calcTool.name} — Free Online Calculator | Stock Scorcher`,
        description: `${calcTool.desc} Bilkul free, bina login — formula, example aur FAQ ke saath. Education only, no tips.`,
        keywords: `${calcTool.keywords}, free calculator India, Stock Scorcher`,
      }
    : ROUTE_META[cleanPath] || {
        title: "Stock Scorcher | Practical Trading Education & AI Tools",
        description:
          "Learn structured price action, risk management, and AI-assisted chart scanning with Stock Scorcher by Aman Lohar.",
        keywords: "Stock Scorcher, Aman Lohar, Trading Education India, AI Stock Scanners",
      };

  const calcSchema = calcTool
    ? [
        {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `${calcTool.name} — Stock Scorcher`,
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: `${SITE_URL}/calculators/${calcTool.slug}`,
          description: calcTool.desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          publisher: { "@id": `${SITE_URL}/#organization` },
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: calcTool.faqs.map(([q, a]) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Free Trading Tools", item: `${SITE_URL}/free-tools` },
            { "@type": "ListItem", position: 3, name: "Calculators", item: `${SITE_URL}/calculators` },
            { "@type": "ListItem", position: 4, name: calcTool.name, item: `${SITE_URL}/calculators/${calcTool.slug}` },
          ],
        },
      ]
    : null;

  const calculatorsHubSchema =
    cleanPath === "/calculators"
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Stock Scorcher Free Calculators",
          itemListElement: CALCULATORS.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            url: `${SITE_URL}/calculators/${c.slug}`,
          })),
        }
      : null;

  const canonicalUrl = `${SITE_URL}${cleanPath === "/" ? "/" : cleanPath}`;

  return (
    <Helmet>
      <html lang="en-IN" />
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
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Stock Scorcher — Stock Market Education by Aman Lohar" />
      <link rel="alternate" hrefLang="en-IN" href={canonicalUrl} />
      <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />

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
      {calculatorsHubSchema && (
        <script type="application/ld+json">{JSON.stringify(calculatorsHubSchema)}</script>
      )}
      {calcSchema &&
        calcSchema.map((schema, i) => (
          <script key={i} type="application/ld+json">{JSON.stringify(schema)}</script>
        ))}
    </Helmet>
  );
}
