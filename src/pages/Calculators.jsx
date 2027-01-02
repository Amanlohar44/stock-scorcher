import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calculator, PieChart, ShieldAlert, Target, 
  IndianRupee, TrendingUp, Info, ChevronRight, Activity 
} from 'lucide-react';


// ===== Free calculators added from ChatGPT list check (2027-01-02) =====
// All client-side math only. No live/paid market data, no tips.
const fmtINR = (n) => '₹' + Math.round(Number(n)||0).toLocaleString('en-IN');
const fmtNum = (n,d=2) => (Number(n)||0).toLocaleString('en-IN',{maximumFractionDigits:d,minimumFractionDigits:0});
const fmtPct = (n) => fmtNum(n,2) + '%';
const FREE_TOOLS = [
 {id:'cagr',label:'CAGR Calculator',cat:'Returns',desc:'Shuruaat aur ant ki value se saalana growth rate.',fields:[['start','Shuruaat Value (₹)',100000],['end','Ant Value (₹)',200000],['years','Saal',5]],calc:v=>{const c=v.start>0&&v.years>0?(Math.pow(v.end/v.start,1/v.years)-1)*100:0;return [['CAGR',fmtPct(c)],['Total Growth',fmtPct(v.start?(v.end-v.start)/v.start*100:0)],['Profit',fmtINR(v.end-v.start)]];}},
 {id:'roi',label:'ROI / Profit-Loss',cat:'Returns',desc:'Buy-sell par profit/loss aur ROI %.',fields:[['buy','Buy Price (₹)',1000],['sell','Sell Price (₹)',1150],['qty','Quantity',50]],calc:v=>{const inv=v.buy*v.qty,pl=(v.sell-v.buy)*v.qty;return [['Investment',fmtINR(inv)],['Profit / Loss',fmtINR(pl)],['ROI',fmtPct(inv?pl/inv*100:0)]];}},
 {id:'brokerage',label:'Brokerage + Charges (Estimate)',cat:'Trading',desc:'Delivery estimate — brokerage, STT, exchange, GST. Asli charges broker par depend karte hain.',fields:[['buy','Buy Price (₹)',1000],['sell','Sell Price (₹)',1050],['qty','Quantity',100],['brokerage','Brokerage per order (₹)',20]],calc:v=>{const bv=v.buy*v.qty,sv=v.sell*v.qty,stt=(bv+sv)*0.001,ex=(bv+sv)*0.0000325,stamp=bv*0.00015,sebi=(bv+sv)*0.000001,gst=(v.brokerage*2+ex)*0.18,total=v.brokerage*2+stt+ex+stamp+sebi+gst,pl=sv-bv-total;return [['Buy Value',fmtINR(bv)],['Sell Value',fmtINR(sv)],['STT (approx)',fmtINR(stt)],['Total Charges (approx)',fmtINR(total)],['Net Profit/Loss',fmtINR(pl)],['Breakeven Sell Price','₹'+fmtNum(v.qty?(bv+total)/v.qty:0)]];}},
 {id:'riskreward',label:'Risk-Reward + Target',cat:'Trading',desc:'Entry, stop loss aur target se risk-reward ratio.',fields:[['entry','Entry Price (₹)',1000],['sl','Stop Loss (₹)',950],['target','Target Price (₹)',1150],['qty','Quantity',20]],calc:v=>{const risk=Math.abs(v.entry-v.sl),rew=Math.abs(v.target-v.entry);return [['Risk per Share',fmtINR(risk)],['Reward per Share',fmtINR(rew)],['Risk : Reward','1 : '+fmtNum(risk?rew/risk:0)],['Max Loss',fmtINR(risk*v.qty)],['Max Profit',fmtINR(rew*v.qty)]];}},
 {id:'average',label:'Average Price Calculator',cat:'Trading',desc:'Do buy ke baad average price.',fields:[['p1','Pehla Buy Price (₹)',1000],['q1','Pehli Quantity',50],['p2','Doosra Buy Price (₹)',900],['q2','Doosri Quantity',50]],calc:v=>{const q=v.q1+v.q2,amt=v.p1*v.q1+v.p2*v.q2;return [['Total Quantity',fmtNum(q,0)],['Total Amount',fmtINR(amt)],['Average Price','₹'+fmtNum(q?amt/q:0)]];}},
 {id:'quantity',label:'Stock Quantity Calculator',cat:'Trading',desc:'Budget se kitne share aayenge.',fields:[['budget','Budget (₹)',50000],['price','Share Price (₹)',1250]],calc:v=>{const q=v.price>0?Math.floor(v.budget/v.price):0;return [['Quantity',fmtNum(q,0)],['Use Hoga',fmtINR(q*v.price)],['Bacha Hua',fmtINR(v.budget-q*v.price)]];}},
 {id:'dividend',label:'Dividend Yield Calculator',cat:'Returns',desc:'Dividend per share se yield %.',fields:[['price','Share Price (₹)',1000],['dps','Dividend per Share (₹)',25],['qty','Quantity',100]],calc:v=>{return [['Dividend Yield',fmtPct(v.price?v.dps/v.price*100:0)],['Total Dividend',fmtINR(v.dps*v.qty)],['Investment',fmtINR(v.price*v.qty)]];}},
 {id:'emi',label:'EMI Calculator',cat:'Planning',desc:'Loan EMI, total interest.',fields:[['loan','Loan Amount (₹)',500000],['rate','Interest Rate % (saal)',9],['years','Saal',5]],calc:v=>{const r=v.rate/1200,n=v.years*12,emi=r>0?v.loan*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):(n?v.loan/n:0);return [['Monthly EMI',fmtINR(emi)],['Total Payment',fmtINR(emi*n)],['Total Interest',fmtINR(emi*n-v.loan)]];}},
 {id:'fd',label:'FD Calculator',cat:'Planning',desc:'Fixed deposit maturity (quarterly compounding).',fields:[['principal','Deposit (₹)',100000],['rate','Interest Rate % (saal)',7],['years','Saal',5]],calc:v=>{const m=v.principal*Math.pow(1+v.rate/400,4*v.years);return [['Maturity Value',fmtINR(m)],['Interest',fmtINR(m-v.principal)]];}},
 {id:'rd',label:'RD Calculator',cat:'Planning',desc:'Recurring deposit maturity estimate.',fields:[['monthly','Monthly Deposit (₹)',5000],['rate','Interest Rate % (saal)',7],['years','Saal',5]],calc:v=>{const n=v.years*12,r=v.rate/1200,m=r>0?v.monthly*((Math.pow(1+r,n)-1)/r)*(1+r):v.monthly*n;return [['Total Deposit',fmtINR(v.monthly*n)],['Maturity Value',fmtINR(m)],['Interest',fmtINR(m-v.monthly*n)]];}},
 {id:'swp',label:'SWP Calculator',cat:'Planning',desc:'Har mahine nikalne ke baad kitna bachega.',fields:[['corpus','Shuruaat Corpus (₹)',1000000],['withdraw','Monthly Withdrawal (₹)',8000],['rate','Expected Return % (saal)',10],['years','Saal',10]],calc:v=>{let bal=v.corpus;const r=v.rate/1200;for(let i=0;i<v.years*12;i++){bal=bal*(1+r)-v.withdraw;if(bal<0){bal=0;break;}}return [['Total Nikala',fmtINR(v.withdraw*v.years*12)],['Bacha Hua Balance',fmtINR(bal)]];}},
 {id:'stepupsip',label:'Step-up SIP Calculator',cat:'Planning',desc:'Har saal SIP badhane par maturity.',fields:[['monthly','Monthly SIP (₹)',5000],['stepup','Saalana Step-up %',10],['rate','Expected Return % (saal)',12],['years','Saal',15]],calc:v=>{let bal=0,inv=0,amt=v.monthly;const r=v.rate/1200;for(let y=0;y<v.years;y++){for(let m=0;m<12;m++){bal=(bal+amt)*(1+r);inv+=amt;}amt*=1+v.stepup/100;}return [['Total Invested',fmtINR(inv)],['Maturity Value',fmtINR(bal)],['Est. Returns',fmtINR(bal-inv)]];}},
 {id:'inflation',label:'Inflation Calculator',cat:'Planning',desc:'Mehngai ke baad aaj ke paise ki keemat.',fields:[['amount','Aaj ki Amount (₹)',100000],['rate','Inflation % (saal)',6],['years','Saal',10]],calc:v=>{const future=v.amount*Math.pow(1+v.rate/100,v.years);return [['Future me Chahiye',fmtINR(future)],['Aaj ki Value Future me',fmtINR(v.amount/Math.pow(1+v.rate/100,v.years))]];}},
 {id:'goal',label:'Retirement / Goal SIP',cat:'Planning',desc:'Goal ke liye monthly SIP kitni chahiye.',fields:[['goal','Goal Amount (₹)',10000000],['rate','Expected Return % (saal)',12],['years','Saal',20]],calc:v=>{const r=v.rate/1200,n=v.years*12,sip=r>0?v.goal*r/((Math.pow(1+r,n)-1)*(1+r)):(n?v.goal/n:0);return [['Monthly SIP Chahiye',fmtINR(sip)],['Total Invested',fmtINR(sip*n)]];}},
 {id:'ratios',label:'PE / EPS / ROE / ROCE',cat:'Research',desc:'Company ke basic ratios — khud ke numbers dalo, koi live data nahi.',fields:[['price','Share Price (₹)',1000],['eps','EPS (₹)',50],['netProfit','Net Profit (₹ Cr)',500],['equity','Equity (₹ Cr)',2500],['ebit','EBIT (₹ Cr)',700],['capital','Capital Employed (₹ Cr)',4000],['debt','Total Debt (₹ Cr)',1000],['shares','Shares Outstanding (Cr)',10],['book','Book Value per Share (₹)',400]],calc:v=>{return [['P/E Ratio',fmtNum(v.eps?v.price/v.eps:0)],['ROE',fmtPct(v.equity?v.netProfit/v.equity*100:0)],['ROCE',fmtPct(v.capital?v.ebit/v.capital*100:0)],['Debt / Equity',fmtNum(v.equity?v.debt/v.equity:0)],['Market Cap',fmtINR(v.price*v.shares*10000000)],['Price / Book',fmtNum(v.book?v.price/v.book:0)]];}},
 {id:'fibonacci',label:'Fibonacci Levels',cat:'Trading',desc:'High-low se retracement levels (education only).',fields:[['high','High Price (₹)',1200],['low','Low Price (₹)',1000]],calc:v=>{const d=v.high-v.low;return [23.6,38.2,50,61.8,78.6].map(p=>[p+'% Level','₹'+fmtNum(v.high-d*p/100)]);}},
 {id:'tax',label:'Capital Gains Tax Estimator',cat:'Trading',desc:'Equity LTCG/STCG rough estimate — tax rules badalte hain, CA se confirm karo.',fields:[['gain','Capital Gain (₹)',200000],['type','1 = Long Term, 0 = Short Term',1]],calc:v=>{const tax=v.type>=1?Math.max(0,v.gain-125000)*0.125:v.gain*0.20;return [['Estimated Tax',fmtINR(tax)],['Tax ke Baad Gain',fmtINR(v.gain-tax)]];}},
];

export default function Calculators() {
  const [activeTab, setActiveTab] = useState('position');
  const [toolValues, setToolValues] = useState(() => Object.fromEntries(FREE_TOOLS.map(t=>[t.id,Object.fromEntries(t.fields.map(f=>[f[0],f[2]]))])));
  const activeTool = FREE_TOOLS.find(t=>t.id===activeTab);

  // ==========================================
  // STATE: POSITION SIZING CALCULATOR
  // ==========================================
  const [posState, setPosState] = useState({
    accountSize: 100000,
    riskPercent: 1,
    entryPrice: 1500,
    stopLoss: 1450,
  });

  // ==========================================
  // STATE: SIP CALCULATOR
  // ==========================================
  const [sipState, setSipState] = useState({
    monthlyInvestment: 5000,
    expectedRate: 12,
    timePeriod: 10,
  });

  // ==========================================
  // STATE: COMPOUND INTEREST (LUMPSUM)
  // ==========================================
  const [compState, setCompState] = useState({
    principal: 100000,
    expectedRate: 12,
    timePeriod: 10,
  });

  // ==========================================
  // CALCULATIONS LOGIC
  // ==========================================
  const positionResult = useMemo(() => {
    const riskAmount = (posState.accountSize * posState.riskPercent) / 100;
    const riskPerShare = Math.abs(posState.entryPrice - posState.stopLoss);
    
    let shares = 0;
    if (riskPerShare > 0) {
      shares = Math.floor(riskAmount / riskPerShare);
    }
    
    const totalPositionSize = shares * posState.entryPrice;
    const leverageRequired = totalPositionSize > posState.accountSize 
      ? (totalPositionSize / posState.accountSize).toFixed(2) 
      : 0;

    return { riskAmount, riskPerShare, shares, totalPositionSize, leverageRequired };
  }, [posState]);

  const sipResult = useMemo(() => {
    const P = sipState.monthlyInvestment;
    const i = (sipState.expectedRate / 100) / 12; // monthly rate
    const n = sipState.timePeriod * 12; // total months

    const investedAmount = P * n;
    // SIP Formula: M = P × ({[1 + i]^n - 1} / i) × (1 + i)
    let maturityAmount = 0;
    if (i === 0) {
      maturityAmount = investedAmount;
    } else {
      maturityAmount = P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
    }
    
    const estimatedReturns = maturityAmount - investedAmount;
    const investedPercent = (investedAmount / maturityAmount) * 100 || 0;

    return { investedAmount, estimatedReturns, maturityAmount, investedPercent };
  }, [sipState]);

  const compResult = useMemo(() => {
    const P = compState.principal;
    const r = compState.expectedRate / 100;
    const t = compState.timePeriod;

    // A = P(1 + r)^t
    const maturityAmount = P * Math.pow(1 + r, t);
    const estimatedReturns = maturityAmount - P;
    const investedPercent = (P / maturityAmount) * 100 || 0;

    return { investedAmount: P, estimatedReturns, maturityAmount, investedPercent };
  }, [compState]);

  // ==========================================
  // UI COMPONENTS
  // ==========================================
  const TabButton = ({ id, icon: Icon, label }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl font-bold transition-all ${
        activeTab === id 
          ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' 
          : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
      }`}
    >
      <Icon size={20} className={activeTab === id ? 'text-white' : 'text-red-600'} />
      {label}
      {activeTab === id && <ChevronRight size={18} className="ml-auto" />}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-50 pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      
      {/* HEADER SECTION */}
      <div className="max-w-7xl mx-auto mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
          <Calculator className="text-red-600" size={32} />
          Trading Calculators
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2 text-sm sm:text-base">
          20 free calculators — risk, SIP, brokerage, tax, ratios aur planning. Education only, no tips, no live data.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* SIDEBAR TABS */}
        <div className="lg:col-span-4 space-y-3">
          <TabButton id="position" icon={ShieldAlert} label="Position Sizing" />
          <TabButton id="sip" icon={PieChart} label="SIP Calculator" />
          <TabButton id="compound" icon={Target} label="Lumpsum Growth" />
          <p className="pt-4 pb-1 text-xs font-bold uppercase tracking-wider text-zinc-500">Free Tools ({FREE_TOOLS.length} aur)</p>
          {FREE_TOOLS.map(t=><TabButton key={t.id} id={t.id} icon={Calculator} label={t.label} />)}

          {/* Educational Widget */}
          <div className="mt-8 bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 hidden lg:block">
            <h3 className="font-bold flex items-center gap-2 mb-3">
              <Info className="text-red-600" size={18} />
              Why Use Calculators?
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Professional traders never enter a trade without calculating their exact risk. Position sizing ensures that a single losing trade doesn't wipe out your account. For investors, SIP and compounding calculators provide a clear roadmap to financial freedom.
            </p>
          </div>
        </div>

        {/* MAIN CALCULATOR AREA */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            
            {/* 1. POSITION SIZING CALCULATOR */}
            {activeTab === 'position' && (
              <motion.div
                key="position"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden flex flex-col"
              >
                <div className="p-6 sm:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 flex items-center justify-between">
                   <h2 className="text-xl font-bold flex items-center gap-2">
                     <ShieldAlert className="text-red-600" /> Position Size Calculator
                   </h2>
                   <span className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-xs font-bold rounded-lg uppercase tracking-wider">Risk Management</span>
                </div>

                <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Inputs */}
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Total Capital (₹)</label>
                      <input 
                        type="number" 
                        value={posState.accountSize}
                        onChange={(e) => setPosState({...posState, accountSize: Number(e.target.value)})}
                        className="w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Risk per Trade (%)</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={posState.riskPercent}
                        onChange={(e) => setPosState({...posState, riskPercent: Number(e.target.value)})}
                        className="w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Entry Price (₹)</label>
                        <input 
                          type="number" 
                          value={posState.entryPrice}
                          onChange={(e) => setPosState({...posState, entryPrice: Number(e.target.value)})}
                          className="w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Stop Loss (₹)</label>
                        <input 
                          type="number" 
                          value={posState.stopLoss}
                          onChange={(e) => setPosState({...posState, stopLoss: Number(e.target.value)})}
                          className="w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-600/10 rounded-full blur-2xl group-hover:bg-red-600/20 transition-all"></div>
                    
                    <h3 className="text-sm font-bold text-red-900 dark:text-red-400 uppercase tracking-wider mb-6">Trade Plan</h3>
                    
                    <div className="space-y-6">
                      <div>
                        <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Max Risk Amount</p>
                        <p className="text-3xl font-black text-red-600">₹{positionResult.riskAmount.toLocaleString('en-IN')}</p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 border-t border-red-200 dark:border-red-900/50 pt-4">
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Quantity (Shares)</p>
                          <p className="text-xl font-bold text-zinc-900 dark:text-white">{positionResult.shares}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Total Position Size</p>
                          <p className="text-xl font-bold text-zinc-900 dark:text-white">₹{positionResult.totalPositionSize.toLocaleString('en-IN')}</p>
                        </div>
                      </div>

                      {positionResult.leverageRequired > 1 && (
                        <div className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500 p-3 rounded-xl text-xs font-bold flex items-start gap-2">
                          <ShieldAlert size={16} className="shrink-0" />
                          <p>Warning: This position requires {positionResult.leverageRequired}x margin. You might need intraday leverage to execute this.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. SIP CALCULATOR */}
            {activeTab === 'sip' && (
              <motion.div
                key="sip"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden flex flex-col"
              >
                <div className="p-6 sm:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 flex items-center justify-between">
                   <h2 className="text-xl font-bold flex items-center gap-2">
                     <PieChart className="text-red-600" /> SIP Calculator
                   </h2>
                   <span className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-xs font-bold rounded-lg uppercase tracking-wider">Wealth Creation</span>
                </div>

                <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Inputs */}
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Monthly Investment</label>
                        <span className="font-bold text-red-600">₹{sipState.monthlyInvestment.toLocaleString('en-IN')}</span>
                      </div>
                      <input 
                        type="range" min="500" max="100000" step="500" 
                        value={sipState.monthlyInvestment} onChange={(e) => setSipState({...sipState, monthlyInvestment: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Expected Return Rate (p.a)</label>
                        <span className="font-bold text-red-600">{sipState.expectedRate}%</span>
                      </div>
                      <input 
                        type="range" min="1" max="30" step="0.5" 
                        value={sipState.expectedRate} onChange={(e) => setSipState({...sipState, expectedRate: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Time Period</label>
                        <span className="font-bold text-red-600">{sipState.timePeriod} Years</span>
                      </div>
                      <input 
                        type="range" min="1" max="40" step="1" 
                        value={sipState.timePeriod} onChange={(e) => setSipState({...sipState, timePeriod: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-bl-full blur-2xl group-hover:bg-green-500/20 transition-all"></div>
                    
                    <h3 className="text-sm font-bold text-green-900 dark:text-green-400 uppercase tracking-wider mb-6">Maturity Details</h3>
                    
                    <div className="space-y-6">
                      <div>
                        <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Total Value</p>
                        <p className="text-4xl font-black text-green-600">₹{Math.round(sipResult.maturityAmount).toLocaleString('en-IN')}</p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Invested Amount</p>
                          <p className="text-lg font-bold text-zinc-900 dark:text-white">₹{Math.round(sipResult.investedAmount).toLocaleString('en-IN')}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Est. Returns</p>
                          <p className="text-lg font-bold text-zinc-900 dark:text-white">₹{Math.round(sipResult.estimatedReturns).toLocaleString('en-IN')}</p>
                        </div>
                      </div>

                      {/* Visual Progress Bar */}
                      <div className="pt-2">
                        <div className="w-full h-3 bg-green-200 dark:bg-green-900/50 rounded-full overflow-hidden flex">
                          <div style={{ width: `${sipResult.investedPercent}%` }} className="h-full bg-zinc-400 dark:bg-zinc-600" title="Invested Amount"></div>
                          <div style={{ width: `${100 - sipResult.investedPercent}%` }} className="h-full bg-green-500" title="Wealth Gained"></div>
                        </div>
                        <div className="flex justify-between text-[10px] font-bold text-zinc-500 mt-2">
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-zinc-400"></div> Invested</span>
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Returns</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 3. COMPOUND INTEREST CALCULATOR */}
            {activeTab === 'compound' && (
              <motion.div
                key="compound"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden flex flex-col"
              >
                <div className="p-6 sm:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 flex items-center justify-between">
                   <h2 className="text-xl font-bold flex items-center gap-2">
                     <Target className="text-red-600" /> Lumpsum Growth
                   </h2>
                   <span className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-xs font-bold rounded-lg uppercase tracking-wider">Compounding</span>
                </div>

                <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Inputs */}
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Total Investment</label>
                        <span className="font-bold text-red-600">₹{compState.principal.toLocaleString('en-IN')}</span>
                      </div>
                      <input 
                        type="range" min="10000" max="10000000" step="10000" 
                        value={compState.principal} onChange={(e) => setCompState({...compState, principal: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Expected Return Rate (p.a)</label>
                        <span className="font-bold text-red-600">{compState.expectedRate}%</span>
                      </div>
                      <input 
                        type="range" min="1" max="50" step="1" 
                        value={compState.expectedRate} onChange={(e) => setCompState({...compState, expectedRate: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Time Period</label>
                        <span className="font-bold text-red-600">{compState.timePeriod} Years</span>
                      </div>
                      <input 
                        type="range" min="1" max="40" step="1" 
                        value={compState.timePeriod} onChange={(e) => setCompState({...compState, timePeriod: Number(e.target.value)})}
                        className="w-full accent-red-600"
                      />
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="bg-gradient-to-br from-zinc-900 to-black dark:from-zinc-900 dark:to-zinc-950 text-white rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-red-600/10 rounded-full blur-3xl group-hover:bg-red-600/20 transition-all"></div>
                    
                    <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                      <Activity size={16} className="text-red-500" /> Magic of Compounding
                    </h3>
                    
                    <div className="space-y-6">
                      <div>
                        <p className="text-sm font-semibold text-zinc-400 mb-1">Future Value</p>
                        <p className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-yellow-500">
                          ₹{Math.round(compResult.maturityAmount).toLocaleString('en-IN')}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4">
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 mb-1">Principal Amount</p>
                          <p className="text-lg font-bold text-white">₹{Math.round(compResult.investedAmount).toLocaleString('en-IN')}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-500 mb-1">Wealth Earned</p>
                          <p className="text-lg font-bold text-green-400">+₹{Math.round(compResult.estimatedReturns).toLocaleString('en-IN')}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}


            {activeTool && (
              <motion.div key={activeTool.id} initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}
                className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 sm:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50">
                  <h2 className="text-xl font-bold">{activeTool.label}</h2>
                  <p className="text-sm text-zinc-500 mt-1">{activeTool.desc}</p>
                </div>
                <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-5">
                    {activeTool.fields.map(([k,label])=>(
                      <div key={k}>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">{label}</label>
                        <input type="number" value={toolValues[activeTool.id][k]}
                          onChange={e=>setToolValues(prev=>({...prev,[activeTool.id]:{...prev[activeTool.id],[k]:Number(e.target.value)}}))}
                          className="w-full bg-slate-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 font-bold focus:outline-none focus:border-red-600" />
                      </div>
                    ))}
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-2xl p-6 h-fit">
                    <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Result</h3>
                    <div className="space-y-3">
                      {activeTool.calc(toolValues[activeTool.id]).map(([label,value])=>(
                        <div key={label} className="flex justify-between gap-4 border-b border-green-200/60 dark:border-green-900/40 pb-2">
                          <span className="text-sm text-zinc-600 dark:text-zinc-400">{label}</span>
                          <span className="font-black text-green-700 dark:text-green-400 text-right">{value}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-4">Education only — ye estimate hai, koi tip ya return promise nahi. Market risk hota hai.</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}