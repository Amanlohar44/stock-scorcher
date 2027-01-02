import React, { useState, useMemo, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calculator, Search, ArrowRight, ArrowLeft, ChevronRight,
  ShieldCheck, BookOpen, HelpCircle, Sparkles,
} from 'lucide-react';
import { CALCULATORS, CALCULATOR_CATEGORIES, getCalculator } from '../data/calculators';

// ===== Calculators hub (/calculators) + har calculator ka alag SEO page
// ===== (/calculators/<slug>) — 2027-01-02. Education only, no tips.

const inputCls =
  'w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all';

function CalculatorWidget({ tool }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(tool.fields.map((f) => [f[0], f[2]]))
  );
  useEffect(() => {
    setValues(Object.fromEntries(tool.fields.map((f) => [f[0], f[2]])));
  }, [tool.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(() => {
    try { return tool.calc(values); } catch { return []; }
  }, [tool, values]);

  return (
    <div className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
      <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-5">
          {tool.fields.map(([k, label]) => (
            <div key={k}>
              <label htmlFor={`${tool.slug}-${k}`} className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
                {label}
              </label>
              <input
                id={`${tool.slug}-${k}`}
                type="number"
                value={values[k]}
                onChange={(e) => setValues((p) => ({ ...p, [k]: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
          ))}
        </div>
        <div className="bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-2xl p-6 h-fit">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Result</h2>
          <div className="space-y-3">
            {results.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-green-200/60 dark:border-green-900/40 pb-2">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">{label}</span>
                <span className="font-black text-green-700 dark:text-green-400 text-right">{value}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500 mt-4">
            Education only — ye estimate hai, koi tip ya return promise nahi. Market me risk hota hai.
          </p>
        </div>
      </div>
    </div>
  );
}

function RelatedCalculators({ current }) {
  const related = [
    ...CALCULATORS.filter((c) => c.cat === current.cat && c.slug !== current.slug),
    ...CALCULATORS.filter((c) => c.cat !== current.cat && c.slug !== current.slug),
  ].slice(0, 6);
  return (
    <section className="mt-12">
      <h2 className="text-xl font-extrabold mb-4">Aur Free Calculators</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {related.map((c) => (
          <Link
            key={c.slug}
            to={`/calculators/${c.slug}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 font-bold text-sm hover:border-red-500 transition"
          >
            <span>{c.name}</span>
            <ArrowRight size={16} className="text-red-600 shrink-0" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function CalculatorDetail({ tool }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-50 pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-zinc-500 mb-6">
          <Link to="/" className="hover:text-red-600 font-semibold">Home</Link>
          <ChevronRight size={14} />
          <Link to="/free-tools" className="hover:text-red-600 font-semibold">Free Trading Tools</Link>
          <ChevronRight size={14} />
          <Link to="/calculators" className="hover:text-red-600 font-semibold">Calculators</Link>
          <ChevronRight size={14} />
          <span className="font-bold text-zinc-800 dark:text-zinc-200">{tool.name}</span>
        </nav>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/10 border border-red-600/20 text-red-600 text-[11px] font-black uppercase tracking-widest">
            <Calculator size={13} /> Free • {tool.cat} • Bina Login
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-4">{tool.name}</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-3 text-base leading-relaxed max-w-3xl">{tool.desc}</p>
        </motion.div>

        <div className="mt-8">
          <CalculatorWidget tool={tool} />
        </div>

        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <h2 className="font-extrabold flex items-center gap-2 mb-3">
              <BookOpen size={18} className="text-red-600" /> Formula
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed font-semibold">{tool.formula}</p>
            <h3 className="font-extrabold mt-6 mb-2">Example</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{tool.example}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <h2 className="font-extrabold flex items-center gap-2 mb-3">
              <Sparkles size={18} className="text-red-600" /> Kaise Use Karein
            </h2>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {tool.how.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold flex items-center gap-2 mb-4">
            <HelpCircle size={20} className="text-red-600" /> Aam Sawal (FAQ)
          </h2>
          <div className="space-y-3">
            {tool.faqs.map(([q, a]) => (
              <div key={q} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <h3 className="font-bold">{q}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-1 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl bg-gradient-to-r from-zinc-900 to-black text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold flex items-center gap-2">
              <ShieldCheck size={20} className="text-yellow-400" /> Stock Market Seekhna Hai?
            </h2>
            <p className="text-sm text-zinc-300 mt-1">
              Day 1-3 free classes se shuruaat karo — education only, no tips, no return promises.
            </p>
          </div>
          <Link to="/free-classes" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-yellow-300 transition">
            Free Classes <ArrowRight size={15} />
          </Link>
        </section>

        <RelatedCalculators current={tool} />

        <Link to="/calculators" className="inline-flex items-center gap-2 mt-10 font-bold text-red-600 hover:underline">
          <ArrowLeft size={16} /> Saare 20 Calculators Dekho
        </Link>
      </div>
    </div>
  );
}

function CalculatorsHub() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const list = CALCULATORS.filter(
    (c) =>
      (cat === 'All' || c.cat === cat) &&
      (c.name + ' ' + c.desc + ' ' + c.keywords).toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-50 pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-zinc-500 mb-6">
          <Link to="/" className="hover:text-red-600 font-semibold">Home</Link>
          <ChevronRight size={14} />
          <Link to="/free-tools" className="hover:text-red-600 font-semibold">Free Trading Tools</Link>
          <ChevronRight size={14} />
          <span className="font-bold text-zinc-800 dark:text-zinc-200">Calculators</span>
        </nav>

        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-600/10 border border-red-600/20 text-red-600 text-[11px] font-black uppercase tracking-widest">
            <Calculator size={14} /> 20 Free Calculators • Bina Login
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-4">
            Free Trading &amp; Investment Calculators
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-3 leading-relaxed">
            Position size, SIP, brokerage, CAGR, EMI, FD, tax aur ratios — har calculator ka alag page,
            formula aur example ke saath. Education only, koi tip ya return promise nahi.
          </p>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Calculator search karo — SIP, brokerage, tax…"
              aria-label="Calculator search"
              className={`${inputCls} pl-11`}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {CALCULATOR_CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest transition ${
                  cat === c
                    ? 'bg-red-600 text-white'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-red-600'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <p className="text-center text-zinc-500 mt-16 font-semibold">
            Koi calculator nahi mila — dusra naam try karo.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
            {list.map((c, i) => (
              <motion.div
                key={c.slug}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.4) }}
              >
                <Link
                  to={`/calculators/${c.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-red-500 hover:shadow-lg hover:shadow-red-600/10 transition"
                >
                  <span className="text-[10px] font-black uppercase tracking-widest text-red-600">{c.cat} • Free</span>
                  <h2 className="font-extrabold mt-2 leading-snug">{c.name}</h2>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed flex-1">{c.desc}</p>
                  <span className="inline-flex items-center gap-1 mt-4 text-sm font-bold text-red-600">
                    Calculator Kholo <ArrowRight size={15} className="group-hover:translate-x-1 transition" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <section className="mt-14 rounded-2xl bg-gradient-to-r from-zinc-900 to-black text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold">Calculators ke Saath Seekhna Bhi Free Hai</h2>
            <p className="text-sm text-zinc-300 mt-1">
              Day 1-3 free classes, glossary aur beginner notes — Stock Scorcher by Aman Lohar.
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Link to="/free-classes" className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-yellow-300 transition">
              Free Classes <ArrowRight size={15} />
            </Link>
            <Link to="/free-tools" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-xs font-black uppercase tracking-widest hover:bg-white/10 transition">
              Free Tools
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function Calculators() {
  const { slug } = useParams();
  if (!slug) return <CalculatorsHub />;
  const tool = getCalculator(slug);
  if (!tool) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-50 pt-32 pb-24 px-4 text-center">
        <h1 className="text-3xl font-extrabold">Calculator Nahi Mila</h1>
        <p className="text-zinc-500 mt-3">Ye calculator page maujood nahi hai.</p>
        <Link to="/calculators" className="inline-flex items-center gap-2 mt-6 font-bold text-red-600 hover:underline">
          <ArrowLeft size={16} /> Saare Calculators Dekho
        </Link>
      </div>
    );
  }
  return <CalculatorDetail key={tool.slug} tool={tool} />;
}
