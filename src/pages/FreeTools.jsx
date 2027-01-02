import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CALCULATORS } from "../data/calculators";
import { motion } from "framer-motion";
import {
  Calculator,
  ArrowRight,
  CheckCircle2,
  Circle,
  RotateCcw,
  TrendingUp,
  ShieldCheck,
  Info,
  Crown,
  Target,
  Percent,
  BookOpen,
  Layers,
  Activity,
  BarChart3,
  Flame,
  Plus,
  Trash2,
  Clock,
  Globe,
  Search,
  Download,
  ClipboardList,
  ExternalLink,
  Sparkles,
  AlertTriangle,
  Compass,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
  },
};

const CHECKLIST_ITEMS = [
  "Higher timeframe trend (Daily / 1H) clearly identified",
  "Clean Support / Resistance, Demand-Supply, or Breakout zone marked",
  "Stop-Loss placed at logical technical invalidation level (not random)",
  "Position size calculated — Max risk is within 1%–2% of total capital",
  "Minimum Risk-to-Reward ratio is at least 1 : 2",
  "Checked for major news, RBI/Fed events, or earnings gap risk",
  "Entry trigger confirmed by candle close & volume (no anticipation)",
  "Calm mindset — not taking this trade out of FOMO or revenge",
];

const PATTERNS_DATA = [
  {
    name: "Hammer",
    type: "Bullish",
    location: "End of a downtrend near key Support",
    signal:
      "Small body at the top with a long lower wick (2x+ body), showing strong buyer rejection of lower prices.",
    slRule: "Below the low of the Hammer candle.",
  },
  {
    name: "Bullish Engulfing",
    type: "Bullish",
    location: "Pullback bottom or major Demand zone",
    signal:
      "A strong green candle completely engulfs the previous red candle's body with above-average volume.",
    slRule: "Below the low of the engulfing pattern.",
  },
  {
    name: "Morning Star",
    type: "Bullish",
    location: "Major support zone after sustained selling",
    signal:
      "3-candle reversal: big red candle → small indecision candle → strong green candle closing above 50% of candle 1.",
    slRule: "Below the middle star candle's low.",
  },
  {
    name: "Shooting Star",
    type: "Bearish",
    location: "Top of an uptrend near key Resistance",
    signal:
      "Small body at the bottom with a long upper wick (2x+ body), signaling seller rejection at higher prices.",
    slRule: "Above the high of the Shooting Star wick.",
  },
  {
    name: "Bearish Engulfing",
    type: "Bearish",
    location: "Resistance zone or extended rally",
    signal:
      "A heavy red candle completely engulfs the previous green candle's body, showing supply takeover.",
    slRule: "Above the high of the engulfing red candle.",
  },
  {
    name: "Evening Star",
    type: "Bearish",
    location: "Peak of a rally near supply zone",
    signal:
      "3-candle reversal: big green candle → small star candle → heavy red candle closing deep into candle 1.",
    slRule: "Above the high of the middle star candle.",
  },
  {
    name: "Cup & Handle",
    type: "Chart Pattern",
    location: "Uptrend continuation on Daily / Weekly charts",
    signal:
      "Rounded U-shaped base followed by a tight downward-drifting handle; breakout occurs above the neckline with strong volume.",
    slRule: "Below the handle's swing low.",
  },
  {
    name: "Head & Shoulders",
    type: "Chart Pattern",
    location: "After an extended bullish rally",
    signal:
      "Three peaks where the middle peak (Head) is highest. Breakdown below the Neckline signals a bearish trend reversal.",
    slRule: "Above the right shoulder high.",
  },
  {
    name: "Double Bottom (W Pattern)",
    type: "Chart Pattern",
    location: "Major support zone after prolonged selling",
    signal:
      "Price tests support twice with similar lows and breaks above the middle peak neckline with volume.",
    slRule: "Below the second bottom low.",
  },
  {
    name: "Inside Bar Squeeze",
    type: "Chart Pattern",
    location: "Mid-trend consolidation pause",
    signal:
      "Current candle stays completely inside the previous Mother candle's High–Low range, signaling an imminent expansion move.",
    slRule: "Opposite side of the Mother candle.",
  },
];

const GLOSSARY_TERMS = [
  {
    term: "Position Sizing",
    cat: "Risk",
    def: "Deciding exact share/lot quantity based on your Stop-Loss distance so that a losing trade only loses a fixed % (like 1%) of capital.",
  },
  {
    term: "Risk-to-Reward Ratio (R:R)",
    cat: "Risk",
    def: "Comparison of how much you risk (Entry to SL) versus how much you aim to make (Entry to Target). Example: ₹10 risk for ₹25 target = 1 : 2.5 R:R.",
  },
  {
    term: "Drawdown",
    cat: "Risk",
    def: "Peak-to-trough percentage drop in your trading account. A 50% drawdown requires a 100% gain just to get back to breakeven.",
  },
  {
    term: "VWAP (Volume Weighted Avg Price)",
    cat: "Indicator",
    def: "Intraday benchmark showing the average price weighted by volume. Institutions often buy near VWAP in uptrends and sell near it in downtrends.",
  },
  {
    term: "EMA (Exponential Moving Average)",
    cat: "Indicator",
    def: "A moving average giving more weight to recent prices. Popular settings: 9/20 EMA for momentum, 50 EMA for swing trend, 200 EMA for long-term trend.",
  },
  {
    term: "RSI (Relative Strength Index)",
    cat: "Indicator",
    def: "Momentum oscillator (0–100). Above 70 is overbought, below 30 is oversold. Bullish/bearish divergences often warn of trend reversals.",
  },
  {
    term: "Open Interest (OI)",
    cat: "F&O",
    def: "Total number of active, unsettled Futures or Options contracts. Rising price + rising OI confirms strong bullish participation.",
  },
  {
    term: "PCR (Put-Call Ratio)",
    cat: "F&O",
    def: "Total Put OI divided by Total Call OI. Above 1.0 generally reflects bullish sentiment (put writers active); extreme readings (>1.5 or <0.6) warn of reversals.",
  },
  {
    term: "Implied Volatility (IV)",
    cat: "F&O",
    def: "Market's expectation of future price movement priced into options. High IV makes option premiums expensive; IV Crush after results drops premiums sharply.",
  },
  {
    term: "Theta Decay",
    cat: "F&O",
    def: "The rate at which an option loses value each day as expiry approaches. Works against option buyers and in favor of option sellers.",
  },
  {
    term: "Liquidity Sweep / Stop Hunt",
    cat: "Price Action",
    def: "Price briefly spikes above resistance or below support to trigger retail stop-losses before sharply reversing in the real direction.",
  },
  {
    term: "Breakout & Retest",
    cat: "Price Action",
    def: "Price breaks a key resistance level, pulls back to test that same level as new support, and continues higher — offering a safer entry.",
  },
  {
    term: "Order Block (Supply/Demand Zone)",
    cat: "Price Action",
    def: "Price area where heavy institutional buying or selling originated, leaving a sharp impulsive move away from the zone.",
  },
  {
    term: "Slippage",
    cat: "Execution",
    def: "Difference between your expected order price and the actual executed price, common during high volatility or illiquid stocks/options.",
  },
  {
    term: "Trailing Stop-Loss (TSL)",
    cat: "Risk",
    def: "Moving your stop-loss up (in longs) as price moves in your favor to lock in profits while staying in a strong trend.",
  },
  {
    term: "Circuit Limit (UC / LC)",
    cat: "Indian Market",
    def: "Maximum daily % move (5%, 10%, or 20%) allowed by NSE/BSE on a non-F&O stock in a single trading session to prevent extreme volatility.",
  },
  {
    term: "STT (Securities Transaction Tax)",
    cat: "Indian Market",
    def: "Direct government tax levied on buying/selling equities and F&O contracts on Indian exchanges like NSE and BSE.",
  },
  {
    term: "Expectancy",
    cat: "Risk",
    def: "Average amount you expect to win or lose per trade over a large sample: (Win% × Avg Win) − (Loss% × Avg Loss).",
  },
];

const OFFICIAL_RESOURCES = [
  {
    name: "TradingView Charts",
    tag: "Charting",
    desc: "Free interactive candlestick charts, indicators, and multi-timeframe layouts for NSE, Crypto & Forex.",
    url: "https://www.tradingview.com/",
  },
  {
    name: "NSE India Official",
    tag: "Indian Market",
    desc: "Live Option Chain, FII/DII data, bulk deals, corporate announcements, and index heatmaps.",
    url: "https://www.nseindia.com/",
  },
  {
    name: "Screener.in",
    tag: "Fundamentals",
    desc: "Clean financial ratios, quarterly results, promoter holding, and custom stock screeners for Indian companies.",
    url: "https://www.screener.in/",
  },
  {
    name: "SEBI Investor Education",
    tag: "Compliance & Basics",
    desc: "Official Indian market regulator's free educational portal for investor awareness and safety.",
    url: "https://investor.sebi.gov.in/",
  },
  {
    name: "CoinGecko",
    tag: "Crypto",
    desc: "Crypto prices and market-cap rankings (data may be delayed).",
    url: "https://www.coingecko.com/",
  },
  {
    name: "Forex Factory Calendar",
    tag: "Global Macro",
    desc: "Track high-impact US Fed, CPI inflation, NFP, and global central bank news events.",
    url: "https://www.forexfactory.com/calendar",
  },
];

const DRAWDOWN_TABLE = [
  { loss: "5%", gain: "5.3%", level: "Safe Zone" },
  { loss: "10%", gain: "11.1%", level: "Manageable" },
  { loss: "20%", gain: "25.0%", level: "Caution" },
  { loss: "30%", gain: "42.9%", level: "Hard Recovery" },
  { loss: "50%", gain: "100.0%", level: "Danger Zone" },
  { loss: "75%", gain: "300.0%", level: "Near Blowup" },
];

const JOURNAL_STORAGE_KEY = "stock_scorcher_free_journal_v1";

export default function FreeTools() {
  const [activeTab, setActiveTab] = useState("position");
  const [activeCategory, setActiveCategory] = useState("all");

  // 1. Position Size State
  const [capital, setCapital] = useState("100000");
  const [riskPercent, setRiskPercent] = useState("1");
  const [entryPrice, setEntryPrice] = useState("500");
  const [stopLoss, setStopLoss] = useState("480");
  const [targetPrice, setTargetPrice] = useState("540");

  // 2. NSE Brokerage & Charges State
  const [segment, setSegment] = useState("intraday");
  const [buyPrice, setBuyPrice] = useState("500");
  const [sellPrice, setSellPrice] = useState("520");
  const [tradeQty, setTradeQty] = useState("100");

  // 3. Stock Average Calculator State
  const [avgEntries, setAvgEntries] = useState([
    { qty: "50", price: "500" },
    { qty: "50", price: "440" },
  ]);
  const [currentCmp, setCurrentCmp] = useState("485");

  // 4. Pivot & Fibonacci Calculator State
  const [pivotHigh, setPivotHigh] = useState("24500");
  const [pivotLow, setPivotLow] = useState("24150");
  const [pivotClose, setPivotClose] = useState("24380");
  const [pivotMode, setPivotMode] = useState("classic");
  const [fibTrend, setFibTrend] = useState("uptrend");

  // 5. Compounding Calculator State
  const [compCapital, setCompCapital] = useState("100000");
  const [compMonthlyPct, setCompMonthlyPct] = useState("1");
  const [compMonths, setCompMonths] = useState("12");
  const [compMonthlyAdd, setCompMonthlyAdd] = useState("5000");

  // 6. Win-Rate & Expectancy State
  const [simCapital, setSimCapital] = useState("100000");
  const [simRiskPct, setSimRiskPct] = useState("1");
  const [simRR, setSimRR] = useState("2");
  const [simWinRate, setSimWinRate] = useState("45");
  const [simTrades, setSimTrades] = useState("20");

  // 7. Free Trade Journal State (LocalStorage)
  const [journalTrades, setJournalTrades] = useState(() => {
    try {
      const saved = localStorage.getItem(JOURNAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [jSymbol, setJSymbol] = useState("");
  const [jMarket, setJMarket] = useState("NSE Equity");
  const [jSide, setJSide] = useState("LONG");
  const [jEntry, setJEntry] = useState("");
  const [jExit, setJExit] = useState("");
  const [jQty, setJQty] = useState("");
  const [jNote, setJNote] = useState("");

  // 8. Checklist State
  const [checkedItems, setCheckedItems] = useState([]);

  // 9. Live Clock State
  const [now, setNow] = useState(new Date());

  // 10. Patterns Filter
  const [patternFilter, setPatternFilter] = useState("All");

  // 11. Glossary Search
  const [glossarySearch, setGlossarySearch] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(journalTrades));
    } catch {
      // Ignore storage quota errors
    }
  }, [journalTrades]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ==========================
  // MATH 1: POSITION SIZE
  // ==========================
  const cap = parseFloat(capital) || 0;
  const riskPct = parseFloat(riskPercent) || 0;
  const entry = parseFloat(entryPrice) || 0;
  const sl = parseFloat(stopLoss) || 0;
  const target = parseFloat(targetPrice) || 0;

  const riskAmount = (cap * riskPct) / 100;
  const riskPerShare = Math.abs(entry - sl);
  const quantity =
    riskPerShare > 0 ? Math.floor(riskAmount / riskPerShare) : 0;
  const positionValue = quantity * entry;
  const isLong = entry >= sl;
  const rewardPerShare = isLong
    ? Math.max(0, target - entry)
    : Math.max(0, entry - target);
  const rrRatio =
    riskPerShare > 0 && rewardPerShare > 0
      ? (rewardPerShare / riskPerShare).toFixed(2)
      : "0.00";
  const potentialProfit = quantity * rewardPerShare;

  // ==========================
  // MATH 2: NSE BROKERAGE
  // ==========================
  const bPrice = parseFloat(buyPrice) || 0;
  const sPrice = parseFloat(sellPrice) || 0;
  const qty = parseFloat(tradeQty) || 0;

  const buyValue = bPrice * qty;
  const sellValue = sPrice * qty;
  const turnover = buyValue + sellValue;
  const grossPnl = sellValue - buyValue;

  let brokerage = 0;
  let stt = 0;
  let exchangeCharges = 0;
  let stampDuty = 0;

  if (segment === "intraday") {
    brokerage =
      (buyValue > 0 ? Math.min(20, buyValue * 0.0003) : 0) +
      (sellValue > 0 ? Math.min(20, sellValue * 0.0003) : 0);
    stt = sellValue * 0.00025;
    exchangeCharges = turnover * 0.0000297;
    stampDuty = buyValue * 0.00003;
  } else if (segment === "delivery") {
    brokerage = 0;
    stt = turnover * 0.001;
    exchangeCharges = turnover * 0.0000297;
    stampDuty = buyValue * 0.00015;
  } else if (segment === "futures") {
    brokerage =
      (buyValue > 0 ? Math.min(20, buyValue * 0.0003) : 0) +
      (sellValue > 0 ? Math.min(20, sellValue * 0.0003) : 0);
    stt = sellValue * 0.0002;
    exchangeCharges = turnover * 0.0000173;
    stampDuty = buyValue * 0.00002;
  } else {
    // F&O Options
    brokerage = (buyValue > 0 ? 20 : 0) + (sellValue > 0 ? 20 : 0);
    stt = sellValue * 0.001;
    exchangeCharges = turnover * 0.0003503;
    stampDuty = buyValue * 0.00003;
  }

  const sebiCharges = turnover * 0.000001;
  const gst = 0.18 * (brokerage + exchangeCharges + sebiCharges);
  const totalCharges =
    brokerage + stt + exchangeCharges + sebiCharges + stampDuty + gst;
  const netPnl = grossPnl - totalCharges;
  const breakevenPoints = qty > 0 ? totalCharges / qty : 0;

  // ==========================
  // MATH 3: STOCK AVERAGE
  // ==========================
  const updateAvgEntry = (idx, field, val) => {
    setAvgEntries((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const addAvgRow = () => {
    if (avgEntries.length < 6) {
      setAvgEntries((prev) => [...prev, { qty: "", price: "" }]);
    }
  };

  const removeAvgRow = (idx) => {
    if (avgEntries.length > 2) {
      setAvgEntries((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const totalAvgQty = avgEntries.reduce(
    (acc, item) => acc + (parseFloat(item.qty) || 0),
    0
  );
  const totalAvgCost = avgEntries.reduce(
    (acc, item) =>
      acc + (parseFloat(item.qty) || 0) * (parseFloat(item.price) || 0),
    0
  );
  const avgBuyPrice = totalAvgQty > 0 ? totalAvgCost / totalAvgQty : 0;
  const cmpNum = parseFloat(currentCmp) || 0;
  const currentVal = totalAvgQty * cmpNum;
  const unrealizedPnl = cmpNum > 0 ? currentVal - totalAvgCost : 0;
  const unrealizedPct =
    totalAvgCost > 0 && cmpNum > 0
      ? ((unrealizedPnl / totalAvgCost) * 100).toFixed(2)
      : "0.00";

  // ==========================
  // MATH 4: PIVOTS & FIBONACCI
  // ==========================
  const pH = parseFloat(pivotHigh) || 0;
  const pL = parseFloat(pivotLow) || 0;
  const pC = parseFloat(pivotClose) || 0;
  const pRange = Math.max(0, pH - pL);
  const pivotPoint = (pH + pL + pC) / 3;

  const classicLevels = {
    resistances: [
      { label: "R3 (Strong Resistance)", val: pH + 2 * (pivotPoint - pL) },
      { label: "R2 (Resistance 2)", val: pivotPoint + pRange },
      { label: "R1 (Resistance 1)", val: 2 * pivotPoint - pL },
    ],
    supports: [
      { label: "S1 (Support 1)", val: 2 * pivotPoint - pH },
      { label: "S2 (Support 2)", val: pivotPoint - pRange },
      { label: "S3 (Strong Support)", val: pL - 2 * (pH - pivotPoint) },
    ],
  };

  const camarillaLevels = {
    resistances: [
      { label: "R4 (Breakout Long)", val: pC + (pRange * 1.1) / 2 },
      { label: "R3 (Short Reversal)", val: pC + (pRange * 1.1) / 4 },
      { label: "R2 (Resistance 2)", val: pC + (pRange * 1.1) / 6 },
      { label: "R1 (Resistance 1)", val: pC + (pRange * 1.1) / 12 },
    ],
    supports: [
      { label: "S1 (Support 1)", val: pC - (pRange * 1.1) / 12 },
      { label: "S2 (Support 2)", val: pC - (pRange * 1.1) / 6 },
      { label: "S3 (Long Reversal)", val: pC - (pRange * 1.1) / 4 },
      { label: "S4 (Breakdown Short)", val: pC - (pRange * 1.1) / 2 },
    ],
  };

  const fibRatios = [
    { label: "23.6% Shallow Pullback", r: 0.236 },
    { label: "38.2% Healthy Retracement", r: 0.382 },
    { label: "50.0% Mid-Range Equilibrium", r: 0.5 },
    { label: "61.8% Golden Pocket", r: 0.618 },
    { label: "78.6% Deep Retracement", r: 0.786 },
  ];

  const fibLevels = fibRatios.map((item) => ({
    label: item.label,
    val:
      fibTrend === "uptrend" ? pH - pRange * item.r : pL + pRange * item.r,
  }));

  const fibExtension1618 =
    fibTrend === "uptrend" ? pH + pRange * 0.618 : pL - pRange * 0.618;

  // ==========================
  // MATH 5: COMPOUNDING
  // ==========================
  const cStart = parseFloat(compCapital) || 0;
  const cRate = (parseFloat(compMonthlyPct) || 0) / 100;
  const cMonths = Math.min(240, Math.max(1, parseInt(compMonths, 10) || 0));
  const cAdd = parseFloat(compMonthlyAdd) || 0;

  let compBalance = cStart;
  for (let m = 0; m < cMonths; m++) {
    compBalance = compBalance * (1 + cRate) + cAdd;
  }
  const compTotalInvested = cStart + cAdd * cMonths;
  const compTotalProfit = compBalance - compTotalInvested;
  const compMultiplier =
    compTotalInvested > 0
      ? (compBalance / compTotalInvested).toFixed(2)
      : "0.00";

  // ==========================
  // MATH 6: EXPECTANCY
  // ==========================
  const sCap = parseFloat(simCapital) || 0;
  const sRiskAmt = (sCap * (parseFloat(simRiskPct) || 0)) / 100;
  const sRR = parseFloat(simRR) || 0;
  const sWinPct = Math.min(100, Math.max(0, parseFloat(simWinRate) || 0));
  const sTotal = parseInt(simTrades, 10) || 0;

  const winTrades = Math.round((sTotal * sWinPct) / 100);
  const lossTrades = Math.max(0, sTotal - winTrades);
  const totalProfit = winTrades * sRiskAmt * sRR;
  const totalLoss = lossTrades * sRiskAmt;
  const netExpectancy = totalProfit - totalLoss;
  const roiPct = sCap > 0 ? ((netExpectancy / sCap) * 100).toFixed(2) : "0.00";
  const breakevenWinRate = sRR > 0 ? (100 / (1 + sRR)).toFixed(1) : "0.0";

  // ==========================
  // HANDLERS 7: TRADE JOURNAL
  // ==========================
  const handleAddJournalTrade = (e) => {
    e.preventDefault();
    const en = parseFloat(jEntry);
    const ex = parseFloat(jExit);
    const q = parseFloat(jQty);
    if (!jSymbol.trim() || isNaN(en) || isNaN(ex) || isNaN(q) || q <= 0) return;

    const pnl = jSide === "LONG" ? (ex - en) * q : (en - ex) * q;
    const newTrade = {
      id: Date.now(),
      date: new Date().toLocaleDateString("en-IN"),
      symbol: jSymbol.trim().toUpperCase(),
      market: jMarket,
      side: jSide,
      entry: en,
      exit: ex,
      qty: q,
      pnl,
      note: jNote.trim() || "—",
    };

    setJournalTrades((prev) => [newTrade, ...prev]);
    setJSymbol("");
    setJEntry("");
    setJExit("");
    setJQty("");
    setJNote("");
  };

  const deleteJournalTrade = (id) => {
    setJournalTrades((prev) => prev.filter((t) => t.id !== id));
  };

  const exportJournalCsv = () => {
    if (journalTrades.length === 0) return;
    const headers = [
      "Date",
      "Symbol",
      "Market",
      "Side",
      "Entry",
      "Exit",
      "Qty",
      "PnL",
      "Notes",
    ];
    const rows = journalTrades.map((t) => [
      t.date,
      t.symbol,
      t.market,
      t.side,
      t.entry,
      t.exit,
      t.qty,
      t.pnl.toFixed(2),
      `"${String(t.note).replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stock-scorcher-trade-journal.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const journalNetPnl = journalTrades.reduce((sum, t) => sum + t.pnl, 0);
  const journalWins = journalTrades.filter((t) => t.pnl > 0).length;
  const journalWinRate =
    journalTrades.length > 0
      ? ((journalWins / journalTrades.length) * 100).toFixed(1)
      : "0.0";

  // ==========================
  // HANDLERS 8: CHECKLIST
  // ==========================
  const toggleCheck = (index) => {
    setCheckedItems((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };
  const checklistProgress = Math.round(
    (checkedItems.length / CHECKLIST_ITEMS.length) * 100
  );

  // ==========================
  // MATH 9: LIVE MARKET SESSIONS
  // ==========================
  const utcDay = now.getUTCDay(); // 0=Sun, 6=Sat
  const utcMins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istTotalMins = (utcMins + 330) % 1440;
  const istDay = utcMins + 330 >= 1440 ? (utcDay + 1) % 7 : utcDay;
  const isIstWeekday = istDay >= 1 && istDay <= 5;
  const isUtcWeekday = utcDay >= 1 && utcDay <= 5;

  const istClockString = now.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const sessions = [
    {
      name: "NSE / BSE (India)",
      hoursIst: "9:15 AM – 3:30 PM IST",
      open: isIstWeekday && istTotalMins >= 555 && istTotalMins < 930,
      note: "Pre-open: 9:00 AM – 9:15 AM IST",
    },
    {
      name: "Tokyo Session (Asia)",
      hoursIst: "5:30 AM – 11:30 AM IST",
      open: isUtcWeekday && utcMins >= 0 && utcMins < 360,
      note: "Key for JPY pairs & Asian indices",
    },
    {
      name: "London Session (Europe)",
      hoursIst: "1:30 PM – 10:00 PM IST",
      open: isUtcWeekday && utcMins >= 480 && utcMins < 990,
      note: "High Forex & Gold liquidity",
    },
    {
      name: "New York Session (US)",
      hoursIst: "8:00 PM – 2:30 AM IST",
      open: isUtcWeekday && utcMins >= 870 && utcMins < 1260,
      note: "US Stocks, NASDAQ & Gold volatility peak",
    },
    {
      name: "Crypto Markets (Global)",
      hoursIst: "Open 24 Hours / 7 Days",
      open: true,
      note: "Daily candle closes at 5:30 AM IST (00:00 UTC)",
    },
  ];

  // ==========================
  // FILTERED DATA (10 & 11)
  // ==========================
  const filteredPatterns =
    patternFilter === "All"
      ? PATTERNS_DATA
      : PATTERNS_DATA.filter((p) => p.type === patternFilter);

  const filteredGlossary = GLOSSARY_TERMS.filter(
    (g) =>
      g.term.toLowerCase().includes(glossarySearch.toLowerCase()) ||
      g.def.toLowerCase().includes(glossarySearch.toLowerCase()) ||
      g.cat.toLowerCase().includes(glossarySearch.toLowerCase())
  );

  // ==========================
  // ALL 12 TOOLS DIRECTORY
  // ==========================
  const allTools = [
    { id: "all-calculators", label: "20 Calculators", cat: "calculators", icon: Calculator, href: "/calculators" },
    { id: "position", label: "Position Size", cat: "calculators", icon: Calculator },
    { id: "brokerage", label: "NSE Brokerage", cat: "calculators", icon: Percent },
    { id: "average", label: "Stock Average", cat: "calculators", icon: Layers },
    { id: "pivot", label: "Pivots & Fib", cat: "calculators", icon: Activity },
    { id: "compounding", label: "Compounding", cat: "calculators", icon: TrendingUp },
    { id: "expectancy", label: "Win-Rate & Drawdown", cat: "calculators", icon: Target },
    { id: "journal", label: "Trade Journal", cat: "utilities", icon: ClipboardList },
    { id: "checklist", label: "Trade Checklist", cat: "utilities", icon: ShieldCheck },
    { id: "sessions", label: "Market Sessions", cat: "utilities", icon: Clock },
    { id: "patterns", label: "Patterns Sheet", cat: "knowledge", icon: Flame },
    { id: "glossary", label: "A–Z Glossary", cat: "knowledge", icon: Search },
    { id: "resources", label: "Free Vault & Links", cat: "knowledge", icon: Compass },
  ];

  const visibleTabs =
    activeCategory === "all"
      ? allTools
      : allTools.filter((t) => t.cat === activeCategory);

  return (
    <>

      <div className="min-h-screen bg-[#000000] text-white pt-28 pb-20 px-4 sm:px-6 selection:bg-yellow-500/30 selection:text-yellow-200 antialiased">
        <div className="max-w-6xl mx-auto">
          {/* HERO HEADER */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="text-center max-w-3xl mx-auto space-y-4 mb-10"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[11px] font-black uppercase tracking-widest">
              <Sparkles size={14} />
              Free Pro Trading Tools + 20 Calculators • 100% Free
            </span>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
              Complete Free{" "}
              <span className="bg-gradient-to-b from-yellow-300 to-yellow-600 bg-clip-text text-transparent">
                Trading Toolkit
              </span>
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base font-medium leading-relaxed">
              Every calculator, live session clock, auto-saved trade journal,
              candlestick cheat sheet, and learning resource for Stocks, F&amp;O,
              Crypto, and Forex — no login needed.
            </p>
          </motion.div>

          {/* 20 CALCULATORS — HAR CALCULATOR KA ALAG PAGE */}
          <section className="mb-10 rounded-[2rem] border border-yellow-500/30 bg-gradient-to-b from-yellow-500/10 via-[#0a0a0a] to-[#0a0a0a] p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-yellow-400">
                  <Calculator size={15} /> 20 Free Calculators
                </span>
                <h2 className="mt-2 text-xl sm:text-2xl font-black">
                  SIP, CAGR, Brokerage, EMI, FD, Tax, Ratios &amp; More
                </h2>
                <p className="mt-1 text-sm text-zinc-400 max-w-2xl">
                  Har calculator ka apna alag page — formula, example aur FAQ ke saath.
                  Bina login, bilkul free. Education only, koi tip ya return promise nahi.
                </p>
              </div>
              <Link
                to="/calculators"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-yellow-300 transition"
              >
                Saare Calculators <ArrowRight size={15} />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CALCULATORS.map((c) => (
                <Link
                  key={c.slug}
                  to={`/calculators/${c.slug}`}
                  className="group rounded-2xl border border-white/10 bg-black/60 p-4 text-left hover:border-yellow-400/60 hover:bg-yellow-500/5 transition"
                >
                  <span className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
                    {c.cat} • Free
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2 font-extrabold text-sm leading-snug">
                    {c.name}
                    <ArrowRight size={14} className="shrink-0 text-yellow-400 group-hover:translate-x-1 transition" />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* CATEGORY FILTER PILLS */}
          <div className="flex flex-wrap justify-center gap-2 mb-5">
            {[
              { id: "all", label: "All Tools" },
              { id: "calculators", label: "Calculators" },
              { id: "utilities", label: "Journal & Live (3)" },
              { id: "knowledge", label: "Guides & Vault (3)" },
            ].map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setActiveCategory(c.id);
                  if (c.id !== "all") {
                    const firstInCat = allTools.find((t) => t.cat === c.id);
                    if (firstInCat) setActiveTab(firstInCat.id);
                  }
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest transition cursor-pointer ${
                  activeCategory === c.id
                    ? "bg-white text-black"
                    : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* TOOL SWITCHER TABS */}
          <div className="flex flex-wrap justify-center gap-2.5 mb-10">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              if (tab.href) {
                return (
                  <Link
                    key={tab.id}
                    to={tab.href}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer bg-yellow-400/10 text-yellow-300 border border-yellow-500/40 hover:bg-yellow-400 hover:text-black"
                  >
                    <Icon size={15} />
                    {tab.label}
                    <ArrowRight size={14} />
                  </Link>
                );
              }
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? "bg-yellow-400 text-black shadow-[0_0_25px_rgba(250,204,21,0.25)]"
                      : "bg-[#0d0d0d] text-zinc-400 border border-white/10 hover:border-yellow-500/40 hover:text-white"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ==========================================
              1. POSITION SIZE & RISK CALCULATOR
          ========================================== */}
          {activeTab === "position" && (
            <motion.div
              key="position"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10 shadow-[0_0_60px_rgba(250,204,21,0.05)]"
            >
              <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-black">
                  Position Size &amp; Risk Calculator
                </h2>
                <p className="text-zinc-400 text-sm mt-1">
                  Auto-detects Long or Short setups based on Entry &amp;
                  Stop-Loss. Works for Stocks, Crypto, and Forex.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Total Capital (₹ / $)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={capital}
                      onChange={(e) => setCapital(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Risk Per Trade (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={riskPercent}
                      onChange={(e) => setRiskPercent(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Entry Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={entryPrice}
                      onChange={(e) => setEntryPrice(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Stop Loss
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={stopLoss}
                      onChange={(e) => setStopLoss(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Target Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-white/10">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                        Recommended Quantity
                      </span>
                      <span
                        className={`text-[11px] font-black uppercase ${
                          isLong ? "text-green-400" : "text-red-400"
                        }`}
                      >
                        {isLong ? "Long Setup" : "Short Setup"}
                      </span>
                    </div>
                    <span className="text-3xl font-black text-yellow-400">
                      {quantity.toLocaleString("en-IN")} Qty
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Max Risk
                      </p>
                      <p className="text-lg font-extrabold text-red-400 mt-1">
                        ₹{Math.round(riskAmount).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Risk : Reward
                      </p>
                      <p className="text-lg font-extrabold text-green-400 mt-1">
                        1 : {rrRatio}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Capital Needed
                      </p>
                      <p className="text-base font-bold text-white mt-1">
                        ₹{Math.round(positionValue).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Est. Target Profit
                      </p>
                      <p className="text-base font-bold text-green-400 mt-1">
                        ₹{Math.round(potentialProfit).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              2. NSE BROKERAGE & TAX CALCULATOR
          ========================================== */}
          {activeTab === "brokerage" && (
            <motion.div
              key="brokerage"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    NSE Brokerage &amp; Charges Calculator
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Full charges breakdown for Intraday, Delivery, F&amp;O
                    Futures &amp; F&amp;O Options.
                  </p>
                </div>

                <div className="inline-flex flex-wrap rounded-xl bg-black border border-white/10 p-1 gap-1">
                  {[
                    { id: "intraday", label: "Intraday" },
                    { id: "delivery", label: "Delivery" },
                    { id: "futures", label: "Futures" },
                    { id: "options", label: "Options" },
                  ].map((seg) => (
                    <button
                      key={seg.id}
                      onClick={() => setSegment(seg.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-black uppercase cursor-pointer transition ${
                        segment === seg.id
                          ? "bg-yellow-400 text-black"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Buy Price (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={buyPrice}
                      onChange={(e) => setBuyPrice(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Sell Price (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={sellPrice}
                      onChange={(e) => setSellPrice(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Total Quantity (
                      {segment === "options" || segment === "futures"
                        ? "Lots × Lot Size"
                        : "Shares"}
                      )
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={tradeQty}
                      onChange={(e) => setTradeQty(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-white/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Net Profit / Loss
                    </span>
                    <span
                      className={`text-3xl font-black ${
                        netPnl >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {netPnl >= 0 ? "+" : "-"}₹
                      {Math.abs(netPnl).toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between text-zinc-400">
                      <span>Turnover</span>
                      <span className="text-white font-semibold">
                        ₹
                        {turnover.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Brokerage</span>
                      <span className="text-white font-semibold">
                        ₹{brokerage.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>STT</span>
                      <span className="text-white font-semibold">
                        ₹{stt.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Exchange + SEBI + Stamp Duty</span>
                      <span className="text-white font-semibold">
                        ₹{(exchangeCharges + sebiCharges + stampDuty).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>GST (18%)</span>
                      <span className="text-white font-semibold">
                        ₹{gst.toFixed(2)}
                      </span>
                    </div>
                    <div className="pt-3 mt-3 border-t border-white/10 flex justify-between font-bold">
                      <span className="text-yellow-400">
                        Total Taxes &amp; Charges
                      </span>
                      <span className="text-yellow-400">
                        ₹{totalCharges.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Points to Breakeven</span>
                      <span className="text-zinc-200 font-bold">
                        ₹{breakevenPoints.toFixed(2)} / unit
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              3. STOCK AVERAGE CALCULATOR
          ========================================== */}
          {activeTab === "average" && (
            <motion.div
              key="average"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Stock Average Price Calculator
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Calculate blended buy price across up to 6 entries and check
                    unrealized P&amp;L at CMP.
                  </p>
                </div>

                {avgEntries.length < 6 && (
                  <button
                    onClick={addAvgRow}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400/10 border border-yellow-500/30 hover:bg-yellow-400 hover:text-black text-yellow-400 text-xs font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    <Plus size={15} />
                    Add Entry
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                  {avgEntries.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-3 items-end bg-black/50 border border-white/5 p-4 rounded-2xl"
                    >
                      <div className="col-span-5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5">
                          Buy #{idx + 1} Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.qty}
                          onChange={(e) =>
                            updateAvgEntry(idx, "qty", e.target.value)
                          }
                          placeholder="Qty"
                          className="w-full rounded-xl bg-black border border-white/10 px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                        />
                      </div>
                      <div className="col-span-5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5">
                          Buy Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.price}
                          onChange={(e) =>
                            updateAvgEntry(idx, "price", e.target.value)
                          }
                          placeholder="Price"
                          className="w-full rounded-xl bg-black border border-white/10 px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        {avgEntries.length > 2 ? (
                          <button
                            onClick={() => removeAvgRow(idx)}
                            className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                            title="Remove entry"
                          >
                            <Trash2 size={16} />
                          </button>
                        ) : (
                          <span className="text-[11px] text-zinc-600 font-bold pb-2">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Current Market Price / CMP (Optional, ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={currentCmp}
                      onChange={(e) => setCurrentCmp(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-white/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Average Price
                    </span>
                    <span className="text-3xl font-black text-yellow-400">
                      ₹{avgBuyPrice.toFixed(2)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Total Qty
                      </p>
                      <p className="text-lg font-extrabold text-white mt-1">
                        {totalAvgQty.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Total Invested
                      </p>
                      <p className="text-lg font-extrabold text-white mt-1">
                        ₹{Math.round(totalAvgCost).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Current Value
                      </p>
                      <p className="text-base font-bold text-zinc-200 mt-1">
                        ₹{Math.round(currentVal).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Unrealized P&amp;L
                      </p>
                      <p
                        className={`text-base font-bold mt-1 ${
                          unrealizedPnl >= 0 ? "text-green-400" : "text-red-400"
                        }`}
                      >
                        {unrealizedPnl >= 0 ? "+" : "-"}₹
                        {Math.round(Math.abs(unrealizedPnl)).toLocaleString("en-IN")}{" "}
                        ({unrealizedPnl >= 0 ? "+" : ""}
                        {unrealizedPct}%)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              4. PIVOT POINTS & FIBONACCI CALCULATOR
          ========================================== */}
          {activeTab === "pivot" && (
            <motion.div
              key="pivot"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Pivot Point &amp; Fibonacci Levels Finder
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Calculate Classic Pivots, Camarilla intraday zones, or
                    Fibonacci Retracement &amp; 1.618 Extension levels.
                  </p>
                </div>

                <div className="inline-flex rounded-xl bg-black border border-white/10 p-1">
                  {[
                    { id: "classic", label: "Classic" },
                    { id: "camarilla", label: "Camarilla" },
                    { id: "fibonacci", label: "Fibonacci" },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setPivotMode(mode.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-black uppercase cursor-pointer transition ${
                        pivotMode === mode.id
                          ? "bg-yellow-400 text-black"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      {pivotMode === "fibonacci" ? "Swing High" : "Previous High"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={pivotHigh}
                      onChange={(e) => setPivotHigh(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      {pivotMode === "fibonacci" ? "Swing Low" : "Previous Low"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={pivotLow}
                      onChange={(e) => setPivotLow(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>

                  {pivotMode !== "fibonacci" ? (
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Previous Close
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={pivotClose}
                        onChange={(e) => setPivotClose(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Trend Direction
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setFibTrend("uptrend")}
                          className={`py-2.5 rounded-xl text-xs font-black uppercase cursor-pointer border transition ${
                            fibTrend === "uptrend"
                              ? "bg-green-500/20 border-green-500 text-green-400"
                              : "bg-black border-white/10 text-zinc-400"
                          }`}
                        >
                          Uptrend Pullback
                        </button>
                        <button
                          onClick={() => setFibTrend("downtrend")}
                          className={`py-2.5 rounded-xl text-xs font-black uppercase cursor-pointer border transition ${
                            fibTrend === "downtrend"
                              ? "bg-red-500/20 border-red-500 text-red-400"
                              : "bg-black border-white/10 text-zinc-400"
                          }`}
                        >
                          Downtrend Pullback
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-3">
                  {pivotMode !== "fibonacci" ? (
                    <>
                      {(pivotMode === "classic"
                        ? classicLevels.resistances
                        : camarillaLevels.resistances
                      ).map((lvl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20"
                        >
                          <span className="text-xs font-bold text-red-400 uppercase">
                            {lvl.label}
                          </span>
                          <span className="text-base font-black text-white">
                            {lvl.val.toFixed(2)}
                          </span>
                        </div>
                      ))}

                      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-yellow-500/15 border border-yellow-500/40">
                        <span className="text-xs font-black text-yellow-400 uppercase tracking-wider">
                          Central Pivot Point (PP)
                        </span>
                        <span className="text-lg font-black text-yellow-300">
                          {pivotPoint.toFixed(2)}
                        </span>
                      </div>

                      {(pivotMode === "classic"
                        ? classicLevels.supports
                        : camarillaLevels.supports
                      ).map((lvl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20"
                        >
                          <span className="text-xs font-bold text-green-400 uppercase">
                            {lvl.label}
                          </span>
                          <span className="text-base font-black text-white">
                            {lvl.val.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </>
                  ) : (
                    <>
                      {fibLevels.map((lvl, i) => (
                        <div
                          key={i}
                          className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                            lvl.label.includes("61.8%")
                              ? "bg-yellow-500/15 border-yellow-500/40"
                              : "bg-zinc-950 border-white/10"
                          }`}
                        >
                          <span
                            className={`text-xs font-bold uppercase ${
                              lvl.label.includes("61.8%")
                                ? "text-yellow-400"
                                : "text-zinc-300"
                            }`}
                          >
                            {lvl.label}
                          </span>
                          <span className="text-base font-black text-white">
                            {lvl.val.toFixed(2)}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 mt-2">
                        <span className="text-xs font-black text-green-400 uppercase">
                          161.8% Target Extension
                        </span>
                        <span className="text-lg font-black text-green-300">
                          {fibExtension1618.toFixed(2)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              5. COMPOUNDING CALCULATOR
          ========================================== */}
          {activeTab === "compounding" && (
            <motion.div
              key="compounding"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-black">
                  Trading &amp; SIP Compounding Calculator
                </h2>
                <p className="text-zinc-400 text-sm mt-1">
                  See how disciplined monthly compounding + regular capital
                  additions grow your corpus over time.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Starting Capital (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={compCapital}
                      onChange={(e) => setCompCapital(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Monthly Return (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={compMonthlyPct}
                      onChange={(e) => setCompMonthlyPct(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Duration (Months)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="240"
                      value={compMonths}
                      onChange={(e) => setCompMonths(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                      Monthly Addition / SIP (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={compMonthlyAdd}
                      onChange={(e) => setCompMonthlyAdd(e.target.value)}
                      className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-5">
                  <div className="pb-4 border-b border-white/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                      Projected Final Corpus
                    </span>
                    <span className="text-3xl font-black text-yellow-400 mt-1 block">
                      ₹{Math.round(compBalance).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Total Invested
                      </p>
                      <p className="text-base font-bold text-white mt-1">
                        ₹{Math.round(compTotalInvested).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                      <p className="text-[11px] font-bold uppercase text-zinc-500">
                        Compounded Gain
                      </p>
                      <p className="text-base font-bold text-green-400 mt-1">
                        +₹{Math.round(compTotalProfit).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="col-span-2 rounded-xl bg-zinc-950 border border-white/5 p-3.5 flex items-center justify-between">
                      <p className="text-xs font-bold uppercase text-zinc-400">
                        Wealth Multiplier
                      </p>
                      <p className="text-xl font-black text-yellow-400">
                        {compMultiplier}x
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              6. WIN-RATE, EXPECTANCY & DRAWDOWN RECOVERY
          ========================================== */}
          {activeTab === "expectancy" && (
            <motion.div
              key="expectancy"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="space-y-8"
            >
              <div className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10">
                <div className="mb-8">
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Win-Rate &amp; Risk-Reward Simulator
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Test why a 1:2 or 1:3 R:R makes money even when half your
                    trades hit Stop-Loss.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Capital (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={simCapital}
                        onChange={(e) => setSimCapital(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Risk Per Trade (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={simRiskPct}
                        onChange={(e) => setSimRiskPct(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Reward Ratio (1 : X)
                      </label>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={simRR}
                        onChange={(e) => setSimRR(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Win Rate (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={simWinRate}
                        onChange={(e) => setSimWinRate(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        Total Trades Simulated
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={simTrades}
                        onChange={(e) => setSimTrades(e.target.value)}
                        className="w-full rounded-xl bg-black border border-white/10 px-4 py-3 text-white font-semibold focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-black/80 border border-white/10 p-6 space-y-5">
                    <div className="flex items-center justify-between pb-4 border-b border-white/10">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Projected Outcome
                      </span>
                      <span
                        className={`text-3xl font-black ${
                          netExpectancy >= 0 ? "text-green-400" : "text-red-400"
                        }`}
                      >
                        {netExpectancy >= 0 ? "+" : "-"}₹
                        {Math.round(Math.abs(netExpectancy)).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase text-zinc-500">
                          Return on Capital
                        </p>
                        <p
                          className={`text-lg font-extrabold mt-1 ${
                            netExpectancy >= 0 ? "text-green-400" : "text-red-400"
                          }`}
                        >
                          {netExpectancy >= 0 ? "+" : ""}
                          {roiPct}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase text-zinc-500">
                          Min Win Rate Needed
                        </p>
                        <p className="text-lg font-extrabold text-yellow-400 mt-1">
                          {breakevenWinRate}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase text-zinc-500">
                          Wins ({winTrades})
                        </p>
                        <p className="text-base font-bold text-green-400 mt-1">
                          +₹{Math.round(totalProfit).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-950 border border-white/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase text-zinc-500">
                          Losses ({lossTrades})
                        </p>
                        <p className="text-base font-bold text-red-400 mt-1">
                          -₹{Math.round(totalLoss).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drawdown Recovery Reference */}
              <div className="rounded-[2rem] border border-white/10 bg-[#0a0a0a] p-6 sm:p-8">
                <div className="flex items-center gap-2.5 mb-4">
                  <AlertTriangle size={20} className="text-yellow-400" />
                  <h3 className="text-xl font-black">
                    Drawdown Recovery Reality Table
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 mb-6">
                  Why protecting capital comes first: the bigger the drawdown,
                  the harder it is mathematically to return to breakeven.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {DRAWDOWN_TABLE.map((row, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-black border border-white/10 p-4 text-center space-y-1.5"
                    >
                      <p className="text-xs font-bold text-red-400 uppercase">
                        -{row.loss} Loss
                      </p>
                      <p className="text-lg font-black text-yellow-400">
                        +{row.gain}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-zinc-500">
                        {row.level}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              7. FREE TRADE JOURNAL (LOCALSTORAGE + CSV)
          ========================================== */}
          {activeTab === "journal" && (
            <motion.div
              key="journal"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Free Trade Journal (Auto-Saved)
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Log your daily trades privately in your browser and export
                    to Excel/CSV anytime — zero account needed.
                  </p>
                </div>

                <button
                  onClick={exportJournalCsv}
                  disabled={journalTrades.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 text-black text-xs font-black uppercase tracking-wider transition cursor-pointer"
                >
                  <Download size={15} />
                  Export CSV
                </button>
              </div>

              {/* Journal Summary Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase text-zinc-500">
                    Total Logged Trades
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {journalTrades.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase text-zinc-500">
                    Win Rate
                  </p>
                  <p className="text-2xl font-black text-yellow-400 mt-1">
                    {journalWinRate}%
                  </p>
                </div>
                <div className="rounded-2xl bg-black/80 border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase text-zinc-500">
                    Net Realized P&amp;L
                  </p>
                  <p
                    className={`text-2xl font-black mt-1 ${
                      journalNetPnl >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {journalNetPnl >= 0 ? "+" : "-"}₹
                    {Math.abs(journalNetPnl).toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>

              {/* Add Trade Form */}
              <form
                onSubmit={handleAddJournalTrade}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-black/60 border border-white/10 p-5 rounded-2xl mb-8"
              >
                <input
                  type="text"
                  required
                  placeholder="Symbol (e.g. RELIANCE, BTC)"
                  value={jSymbol}
                  onChange={(e) => setJSymbol(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                />
                <select
                  value={jMarket}
                  onChange={(e) => setJMarket(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                >
                  <option>NSE Equity</option>
                  <option>F&amp;O Options</option>
                  <option>Crypto</option>
                  <option>Forex</option>
                </select>
                <select
                  value={jSide}
                  onChange={(e) => setJSide(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                >
                  <option value="LONG">LONG (Buy)</option>
                  <option value="SHORT">SHORT (Sell)</option>
                </select>
                <input
                  type="number"
                  required
                  step="any"
                  placeholder="Quantity"
                  value={jQty}
                  onChange={(e) => setJQty(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                />
                <input
                  type="number"
                  required
                  step="any"
                  placeholder="Entry Price"
                  value={jEntry}
                  onChange={(e) => setJEntry(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                />
                <input
                  type="number"
                  required
                  step="any"
                  placeholder="Exit Price"
                  value={jExit}
                  onChange={(e) => setJExit(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                />
                <input
                  type="text"
                  placeholder="Setup / Mistake Note"
                  value={jNote}
                  onChange={(e) => setJNote(e.target.value)}
                  className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs uppercase tracking-widest py-2.5 transition cursor-pointer"
                >
                  + Log Trade
                </button>
              </form>

              {/* Trades List */}
              {journalTrades.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-white/10 rounded-2xl text-zinc-500 text-sm">
                  No trades logged yet. Add your first trade above — it stays
                  saved privately on your device.
                </div>
              ) : (
                <div className="space-y-3">
                  {journalTrades.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/70 border border-white/10"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-white">
                            {t.symbol}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              t.side === "LONG"
                                ? "bg-green-500/15 text-green-400"
                                : "bg-red-500/15 text-red-400"
                            }`}
                          >
                            {t.side}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {t.market} • {t.date}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">
                          Entry: {t.entry} → Exit: {t.exit} • Qty: {t.qty} •{" "}
                          <span className="text-zinc-300">{t.note}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <span
                          className={`text-lg font-black ${
                            t.pnl >= 0 ? "text-green-400" : "text-red-400"
                          }`}
                        >
                          {t.pnl >= 0 ? "+" : "-"}₹
                          {Math.abs(t.pnl).toLocaleString("en-IN", {
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <button
                          onClick={() => deleteJournalTrade(t.id)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                          title="Delete trade"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ==========================================
              8. PRE-TRADE DISCIPLINE CHECKLIST
          ========================================== */}
          {activeTab === "checklist" && (
            <motion.div
              key="checklist"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Pre-Trade Discipline Checklist
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Tick off every rule before placing an order to avoid FOMO
                    and emotional entries.
                  </p>
                </div>

                <button
                  onClick={() => setCheckedItems([])}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 hover:border-yellow-500/40 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-yellow-400 transition cursor-pointer"
                >
                  <RotateCcw size={14} />
                  Reset Checklist
                </button>
              </div>

              <div className="mb-8">
                <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
                  <span className="text-zinc-400">Setup Readiness</span>
                  <span
                    className={
                      checklistProgress === 100
                        ? "text-green-400"
                        : "text-yellow-400"
                    }
                  >
                    {checklistProgress === 100
                      ? "Checklist complete — plan phir bhi apne risk se verify karo"
                      : `${checklistProgress}% (${checkedItems.length}/${CHECKLIST_ITEMS.length})`}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      checklistProgress === 100
                        ? "bg-green-500"
                        : "bg-yellow-400"
                    }`}
                    style={{ width: `${checklistProgress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                {CHECKLIST_ITEMS.map((item, idx) => {
                  const isChecked = checkedItems.includes(idx);
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleCheck(idx)}
                      className={`w-full text-left flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                        isChecked
                          ? "bg-yellow-500/10 border-yellow-500/40 text-white"
                          : "bg-black/60 border-white/5 text-zinc-300 hover:border-white/20"
                      }`}
                    >
                      {isChecked ? (
                        <CheckCircle2
                          size={22}
                          className="text-yellow-400 shrink-0"
                        />
                      ) : (
                        <Circle size={22} className="text-zinc-600 shrink-0" />
                      )}
                      <span
                        className={`text-sm sm:text-base font-medium ${
                          isChecked ? "line-through text-zinc-400" : ""
                        }`}
                      >
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ==========================================
              9. LIVE GLOBAL MARKET SESSIONS & IST CLOCK
          ========================================== */}
          {activeTab === "sessions" && (
            <motion.div
              key="sessions"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-white/10">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Live Global Market Sessions
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Track Indian, Asian, European, US, and Crypto market sessions (timings reference ke liye)
                    trading hours in IST.
                  </p>
                </div>

                <div className="rounded-2xl bg-black border border-yellow-500/30 px-5 py-3 text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
                    Current IST Time
                  </p>
                  <p className="text-xl font-black text-white font-mono">
                    {istClockString}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sessions.map((s, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-black/70 border border-white/10 p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Globe size={16} className="text-yellow-400" />
                        <h3 className="font-black text-white">{s.name}</h3>
                      </div>
                      <p className="text-sm text-zinc-300 font-semibold mt-1">
                        {s.hoursIst}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">{s.note}</p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                        s.open
                          ? "bg-green-500/15 text-green-400 border border-green-500/30"
                          : "bg-zinc-900 text-zinc-500 border border-white/10"
                      }`}
                    >
                      {s.open ? "● LIVE OPEN" : "CLOSED"}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==========================================
              10. CANDLESTICK & CHART PATTERNS SHEET
          ========================================== */}
          {activeTab === "patterns" && (
            <motion.div
              key="patterns"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Candlestick &amp; Chart Patterns Sheet
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    High-probability price action patterns with ideal spot
                    locations and stop-loss rules.
                  </p>
                </div>

                <div className="inline-flex flex-wrap rounded-xl bg-black border border-white/10 p-1 gap-1">
                  {["All", "Bullish", "Bearish", "Chart Pattern"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setPatternFilter(type)}
                      className={`px-3 py-2 rounded-lg text-xs font-black uppercase cursor-pointer transition ${
                        patternFilter === type
                          ? "bg-yellow-400 text-black"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredPatterns.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-black/70 border border-white/10 hover:border-yellow-500/30 p-6 transition space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black text-white">
                        {p.name}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          p.type === "Bullish"
                            ? "bg-green-500/15 text-green-400 border border-green-500/30"
                            : p.type === "Bearish"
                            ? "bg-red-500/15 text-red-400 border border-red-500/30"
                            : "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30"
                        }`}
                      >
                        {p.type}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      <strong className="text-zinc-200">Where to Spot:</strong>{" "}
                      {p.location}
                    </p>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {p.signal}
                    </p>
                    <div className="pt-2 border-t border-white/5 text-xs text-yellow-400 font-semibold">
                      SL Rule: {p.slRule}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==========================================
              11. SEARCHABLE TRADING GLOSSARY (A-Z)
          ========================================== */}
          {activeTab === "glossary" && (
            <motion.div
              key="glossary"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    Trading Glossary (A–Z)
                  </h2>
                  <p className="text-zinc-400 text-sm mt-1">
                    Instant plain-English definitions for Indian stock market,
                    F&amp;O, Price Action, and Risk terms.
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    type="text"
                    placeholder="Search VWAP, PCR, OI, Risk..."
                    value={glossarySearch}
                    onChange={(e) => setGlossarySearch(e.target.value)}
                    className="w-full rounded-xl bg-black border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredGlossary.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-black/70 border border-white/10 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-black text-white">{item.term}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-black uppercase">
                        {item.cat}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      {item.def}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==========================================
              12. FREE RESOURCES, FORMULAS & LINKS VAULT
          ========================================== */}
          {activeTab === "resources" && (
            <motion.div
              key="resources"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="space-y-8"
            >
              {/* Core Formulas */}
              <div className="rounded-[2.2rem] border border-yellow-500/20 bg-gradient-to-b from-[#111111] to-[#050505] p-6 sm:p-10">
                <h2 className="text-2xl sm:text-3xl font-black mb-2">
                  Essential Trading Formulas &amp; Golden Rules
                </h2>
                <p className="text-zinc-400 text-sm mb-6">
                  Bookmark these core mathematical rules used by professional
                  risk managers.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      title: "The 1% Risk Rule",
                      formula: "Max Risk = Total Capital × 0.01",
                      desc: "Never risk more than 1%–2% of your account on a single trade so even 10 losses in a row won't destroy your capital.",
                    },
                    {
                      title: "Exact Share Quantity Formula",
                      formula: "Qty = Max Risk ÷ |Entry Price − Stop Loss|",
                      desc: "Adjust quantity dynamically based on stop-loss width instead of buying random round lots.",
                    },
                    {
                      title: "Breakeven Win Rate Formula",
                      formula: "Min Win % = 100 ÷ (1 + Reward Ratio)",
                      desc: "At 1:2 R:R breakeven win rate lagbhag 33.3% hota hai (charges se pehle). At 1:3 R:R lagbhag 25%.",
                    },
                    {
                      title: "Daily Max Loss Circuit Breaker",
                      formula: "Daily Cap = 2%–3% of Trading Capital",
                      desc: "Shut down your terminal immediately for the day if you hit 2–3 consecutive stop-losses.",
                    },
                  ].map((f, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-black/70 border border-white/10 p-5 space-y-2"
                    >
                      <h3 className="font-black text-white">{f.title}</h3>
                      <p className="text-xs font-mono font-bold text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-3 py-2">
                        {f.formula}
                      </p>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {f.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Official Free External Websites */}
              <div className="rounded-[2.2rem] border border-white/10 bg-[#0a0a0a] p-6 sm:p-10">
                <h3 className="text-2xl font-black mb-2">
                  Top Free Official Market Sources
                </h3>
                <p className="text-zinc-400 text-sm mb-6">
                  Trusted free portals every Indian &amp; global trader uses
                  daily for charts, data, and fundamentals.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {OFFICIAL_RESOURCES.map((res, i) => (
                    <a
                      key={i}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-2xl bg-black border border-white/10 hover:border-yellow-500/40 p-5 flex flex-col justify-between transition"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400">
                            {res.tag}
                          </span>
                          <ExternalLink
                            size={14}
                            className="text-zinc-500 group-hover:text-yellow-400 transition"
                          />
                        </div>
                        <h4 className="font-black text-white group-hover:text-yellow-400 transition">
                          {res.name}
                        </h4>
                        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                          {res.desc}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==========================================
              FREE READING HUB + PRO UPGRADE CTA
          ========================================== */}
          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[2rem] border border-white/10 bg-[#0a0a0a] p-8 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-yellow-400 mb-3">
                  <BookOpen size={15} />
                  Free Reading Hub
                </span>
                <h3 className="text-2xl font-black">
                  Read Our Free Trading Guides
                </h3>
                <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
                  Deep-dive into the 1% position sizing rule, support &amp;
                  resistance zones, and swing trading routines on our blog.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-yellow-400 hover:text-yellow-300"
                >
                  Open Trading Blog
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to="/calculators"
                  className="ml-6 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-yellow-400 hover:text-yellow-300"
                >
                  20 Free Calculators — SIP, CAGR, Brokerage, Tax & More
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="rounded-[2rem] border border-yellow-500/20 bg-gradient-to-br from-[#1a1500] via-[#0a0a0a] to-[#050505] p-8 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-yellow-400 mb-3">
                  <Crown size={15} />
                  Level Up Your Trading
                </span>
                <h3 className="text-2xl font-black">
                  Want AI Scanners &amp; Live Mentorship?
                </h3>
                <p className="text-zinc-300 text-sm mt-2 leading-relaxed">
                  Unlock structured Price Action courses, AI market scanners,
                  paper trading dashboard, and weekly live Q&amp;A sessions.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black text-xs font-black uppercase tracking-widest transition"
                >
                  Explore Courses
                  <ArrowRight size={14} />
                </Link>
                <Link
                  to="/membership"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 hover:border-yellow-400 text-white text-xs font-black uppercase tracking-widest transition"
                >
                  View Pro Plans
                </Link>
              </div>
            </div>
          </div>

          {/* EDUCATIONAL DISCLAIMER */}
          <div className="mt-10 rounded-2xl border border-white/10 bg-zinc-950/90 p-5 flex items-start gap-3">
            <Info size={18} className="text-yellow-500 shrink-0 mt-0.5" />
            <p className="text-xs text-zinc-400 leading-relaxed">
              <strong className="text-zinc-200">Educational Disclaimer:</strong>{" "}
              All calculators, journals, pivot/Fibonacci levels, checklists, and
              external resources on Stock Scorcher are provided strictly for
              educational and self-planning purposes. We are{" "}
              <strong className="text-zinc-200">
                not SEBI-registered investment advisors
              </strong>
              . Always verify exact brokerage/tax charges with your broker
              before placing live trades.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}