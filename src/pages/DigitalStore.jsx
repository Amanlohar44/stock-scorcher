import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Download, NotebookPen, CircleHelp, Search, MessageCircle, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import NewsletterSignup from "../components/NewsletterSignup";

const GLOSSARY = [
  ["Demat Account", "Shares electronic form me rakhne wala account."],
  ["Broker", "Exchange par buy/sell order bhejne wala platform."],
  ["NSE / BSE", "India ke do bade stock exchanges."],
  ["Index", "Selected shares ka group, jaise Nifty 50 aur Sensex."],
  ["Candlestick", "Ek time period ke open, high, low, close ko dikhane wala chart symbol."],
  ["Uptrend", "Higher High aur Higher Low banne wala price trend."],
  ["Downtrend", "Lower High aur Lower Low banne wala price trend."],
  ["Sideways", "Price ek range ke andar ghumta rahe."],
  ["Support", "Neeche ka level jahan buying interest pehle dikha ho."],
  ["Resistance", "Upar ka level jahan selling pressure pehle dikha ho."],
  ["Breakout", "Price kisi important level/range ke bahar close kare."],
  ["Volume", "Kitne shares/units trade hue."],
  ["Stop Loss", "Galat trade se bahar nikalne ka pehle se planned level."],
  ["Position Size", "Risk ke hisab se kitni quantity leni hai."],
  ["Risk-Reward", "Possible risk aur possible reward ka ratio."],
  ["Intraday", "Same day position open aur close karna."],
  ["Swing Trading", "Kuch din/hafto tak position rakhna."],
  ["Delivery", "Shares Demat me lekar hold karna."],
  ["IPO", "Company pehli baar public ko shares offer karti hai."],
  ["Dividend", "Company profit ka hissa shareholders ko de sakti hai."],
  ["Market Cap", "Company ke total shares × current share price."],
  ["P/E Ratio", "Share price aur earnings per share ka ratio."],
  ["EPS", "Earnings per share — company ki per-share kamai."],
  ["ROE", "Return on equity — shareholders ke paise par return."],
  ["Debt", "Company par udhaar. Zyada debt risk badha sakta hai."],
  ["Mutual Fund", "Kai investors ka paisa ek saath invest hone wala fund."],
  ["SIP", "Regular interval par fixed amount invest karna."],
  ["ETF", "Exchange par trade hone wala fund."],
  ["Option", "Fixed price par buy/sell ka right dene wala contract; high risk."],
  ["Futures", "Future date/price par deal ka contract; high risk."],
];

const HELP = [
  ["Free classes kaise milengi?", "Login karke Free Classes page se email request bhejo. Approval ke baad Day 1–3 videos khul jayenge."],
  ["Ebook free hai?", "Beginner Notes PDF is page se free download hai. Ye education ke liye hai, tips ya return promise nahi."],
  ["Journal kaise use karu?", "CSV template download karke Excel/Google Sheets me kholo. Har practice trade ki wajah, risk, emotion aur lesson likho."],
  ["Course join karne par kya milega?", "Structured modules, notes, quiz aur dashboard access plan ke hisab se milta hai. Details Courses page par hain."],
  ["Payment ya login problem ho to?", "WhatsApp ya support email par screenshot ke bina apna registered email aur problem likhkar bhejo. Password/OTP kabhi mat bhejo."],
];

function downloadJournal() {
  const rows = [
    ["Date","Symbol","Setup","Entry Reason","Entry Price","Stop Loss","Target Plan","Quantity","Risk Amount","Emotion","Result","Lesson"],
    ["2027-01-02","EXAMPLE","Practice only","Trend + support samajhne ke liye","","","","","","Calm","","Galti se kya seekha"],
  ];
  const csv = rows.map(r => r.map(v => `"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "stock-scorcher-trading-journal-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function DigitalStore() {
  const [query, setQuery] = useState("");
  const terms = useMemo(() => GLOSSARY.filter(([t,d]) => `${t} ${d}`.toLowerCase().includes(query.toLowerCase())), [query]);

  return (
    <main className="bg-black text-white">
      <section className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-yellow-300"><Sparkles size={14}/> Stock Scorcher Store</span>
        <h1 className="mt-6 max-w-4xl text-4xl font-black leading-tight sm:text-6xl">Seekhne ke digital tools, <span className="text-yellow-400">ek hi jagah.</span></h1>
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-zinc-300 sm:text-lg">Free beginner ebook, trading journal template, glossary aur help centre. Pehle free me seekho, phir structured course ya membership se aage badho. Education only — no tips, no return promises.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#ebook" className="rounded-2xl bg-yellow-400 px-6 py-3.5 text-sm font-black uppercase tracking-wide text-black hover:bg-yellow-300">Free Ebook</a>
          <Link to="/free-classes" className="rounded-2xl border border-white/20 px-6 py-3.5 text-sm font-black uppercase tracking-wide hover:border-yellow-400 hover:text-yellow-300">Free Classes</Link>
          <Link to="/courses" className="rounded-2xl border border-white/20 px-6 py-3.5 text-sm font-black uppercase tracking-wide hover:border-yellow-400 hover:text-yellow-300">Course Dekho</Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 pb-16 md:grid-cols-3">
        <article id="ebook" className="rounded-3xl border border-yellow-400/25 bg-zinc-950 p-7">
          <BookOpen className="text-yellow-400" size={34}/>
          <p className="mt-5 text-xs font-black uppercase tracking-widest text-yellow-300">Free Ebook • 9 Pages</p>
          <h2 className="mt-2 text-2xl font-black">Stock Market Beginner Notes</h2>
          <p className="mt-3 leading-relaxed text-zinc-400">Pehle 7 din ke liye asaan Hinglish notes: market basics, charts, trend, support-resistance aur risk discipline.</p>
          <a href="/downloads/stock-scorcher-beginner-notes.pdf" download className="mt-6 inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-black hover:bg-yellow-300"><Download size={17}/> PDF Download</a>
        </article>

        <article className="rounded-3xl border border-white/10 bg-zinc-950 p-7">
          <NotebookPen className="text-yellow-400" size={34}/>
          <p className="mt-5 text-xs font-black uppercase tracking-widest text-yellow-300">Free Template</p>
          <h2 className="mt-2 text-2xl font-black">Trading Journal Sheet</h2>
          <p className="mt-3 leading-relaxed text-zinc-400">Entry reason, stop loss, risk, emotion aur lesson likhne ke liye ready CSV. Excel ya Google Sheets me khul jayegi.</p>
          <button onClick={downloadJournal} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-black hover:bg-yellow-300"><Download size={17}/> Journal Download</button>
        </article>

        <article className="rounded-3xl border border-white/10 bg-zinc-950 p-7">
          <GraduationCap className="text-yellow-400" size={34}/>
          <p className="mt-5 text-xs font-black uppercase tracking-widest text-yellow-300">Structured Learning</p>
          <h2 className="mt-2 text-2xl font-black">Course & Membership</h2>
          <p className="mt-3 leading-relaxed text-zinc-400">Free resources ke baad step-by-step modules, quiz, notes aur member tools ke liye existing plans dekho.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/courses" className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-black hover:bg-yellow-300">Courses</Link>
            <Link to="/membership" className="rounded-xl border border-white/20 px-5 py-3 text-sm font-black hover:border-yellow-400 hover:text-yellow-300">Membership</Link>
          </div>
        </article>
      </section>

      <section id="glossary" className="border-y border-white/10 bg-zinc-950/60">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <h2 className="text-3xl font-black sm:text-4xl">Stock Market <span className="text-yellow-400">Glossary</span></h2>
          <p className="mt-3 text-zinc-400">30 important words asaan Hinglish me. Search karke turant samjho.</p>
          <label className="mt-7 flex max-w-xl items-center gap-3 rounded-2xl border border-white/15 bg-black px-4 py-3 focus-within:border-yellow-400">
            <Search size={19} className="text-yellow-400"/>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Word search karo — jaise stop loss" className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"/>
          </label>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {terms.map(([term, def]) => (
              <article key={term} className="rounded-2xl border border-white/10 bg-black p-5">
                <h3 className="font-black text-yellow-300">{term}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{def}</p>
              </article>
            ))}
          </div>
          {terms.length===0 && <p className="mt-8 text-zinc-400">Ye word nahi mila. Dusra word try karo.</p>}
        </div>
      </section>

      <section id="help" className="mx-auto max-w-5xl px-5 py-16">
        <div className="flex items-center gap-3"><CircleHelp className="text-yellow-400" size={32}/><h2 className="text-3xl font-black sm:text-4xl">Help Centre</h2></div>
        <div className="mt-8 space-y-4">
          {HELP.map(([q,a]) => (
            <details key={q} className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
              <summary className="cursor-pointer font-black">{q}</summary>
              <p className="mt-3 leading-relaxed text-zinc-400">{a}</p>
            </details>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="https://wa.me/917568216451?text=Namaste%2C%20mujhe%20Stock%20Scorcher%20me%20help%20chahiye" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-green-500 px-5 py-3 text-sm font-black text-black hover:bg-green-400"><MessageCircle size={17}/> WhatsApp Help</a>
          <a href="mailto:support@stockscorcher.com" className="rounded-xl border border-white/20 px-5 py-3 text-sm font-black hover:border-yellow-400 hover:text-yellow-300">support@stockscorcher.com</a>
        </div>
        <p className="mt-8 flex items-start gap-2 text-sm leading-relaxed text-zinc-500"><ShieldCheck className="mt-0.5 shrink-0 text-yellow-400" size={17}/> Market me risk hota hai. Stock Scorcher sirf education deta hai — buy/sell tips, targets ya return guarantee nahi.</p>
      </section>

      <NewsletterSignup />
    </main>
  );
}
