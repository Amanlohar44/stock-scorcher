// ===== Stock Scorcher calculators — shared data (2027-01-02) =====
// All client-side math only. No live/paid market data, no tips, no return promises.
// Har calculator ka alag SEO page: /calculators/<slug>

export const fmtINR = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const fmtNum = (n, d = 2) =>
  (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fmtPct = (n) => fmtNum(n, 2) + '%';

export const CALCULATORS = [
  {
    slug: 'position-size-calculator', id: 'position', name: 'Position Size Calculator', cat: 'Trading',
    desc: 'Capital, risk % aur stop loss se exact quantity nikalo — taaki ek trade me fixed risk se zyada loss na ho.',
    keywords: 'position size calculator India, quantity calculator trading, risk per trade calculator',
    fields: [['capital', 'Total Capital (₹)', 100000], ['riskPercent', 'Risk per Trade (%)', 1], ['entry', 'Entry Price (₹)', 1500], ['sl', 'Stop Loss (₹)', 1450]],
    calc: (v) => {
      const riskAmount = (v.capital * v.riskPercent) / 100;
      const riskPerShare = Math.abs(v.entry - v.sl);
      const shares = riskPerShare > 0 ? Math.floor(riskAmount / riskPerShare) : 0;
      return [['Max Risk Amount', fmtINR(riskAmount)], ['Risk per Share', fmtINR(riskPerShare)], ['Quantity (Shares)', fmtNum(shares, 0)], ['Total Position Size', fmtINR(shares * v.entry)]];
    },
    formula: 'Quantity = (Capital × Risk%) ÷ |Entry Price − Stop Loss|',
    how: ['Apna total trading capital dalo.', 'Ek trade me kitna % risk lena hai wo dalo (beginners ke liye 1% aam rule hai).', 'Entry price aur stop loss dalo — quantity apne aap nikal aayegi.'],
    example: 'Capital ₹1,00,000, risk 1% = ₹1,000. Entry ₹1,500, stop loss ₹1,450, risk per share ₹50. Quantity = 1,000 ÷ 50 = 20 shares.',
    faqs: [['Position sizing kyu zaroori hai?', 'Bina position sizing ke ek galat trade poora account bigad sakta hai. Fixed % risk se loss control me rehta hai.'], ['Beginner ko kitna risk lena chahiye?', 'Aam taur par 1% per trade sikhaya jata hai. Ye education hai, personal advice nahi — apni situation ke hisab se decide karo.']],
  },
  {
    slug: 'sip-calculator', id: 'sip', name: 'SIP Calculator', cat: 'Planning',
    desc: 'Monthly SIP se kitna corpus ban sakta hai — invested amount, estimated returns aur total value.',
    keywords: 'SIP calculator India, mutual fund SIP calculator, monthly investment calculator',
    fields: [['monthly', 'Monthly SIP (₹)', 5000], ['rate', 'Expected Return % (saal)', 12], ['years', 'Saal', 10]],
    calc: (v) => {
      const i = v.rate / 1200, n = v.years * 12, inv = v.monthly * n;
      const m = i > 0 ? v.monthly * ((Math.pow(1 + i, n) - 1) / i) * (1 + i) : inv;
      return [['Total Invested', fmtINR(inv)], ['Est. Returns', fmtINR(m - inv)], ['Total Value', fmtINR(m)]];
    },
    formula: 'M = P × ({[1 + i]^n − 1} ÷ i) × (1 + i), jahan i = monthly rate, n = total months',
    how: ['Har mahine kitna invest karoge wo dalo.', 'Expected return % dalo — ye sirf estimate hai, guarantee nahi.', 'Kitne saal ke liye hai wo dalo aur total value dekho.'],
    example: '₹5,000 monthly SIP, 12% expected return, 10 saal: invested ₹6,00,000, estimated total value lagbhag ₹11,61,695.',
    faqs: [['Kya SIP me return guarantee hota hai?', 'Nahi. Mutual fund market-linked hote hain, return upar-neeche hota hai. Calculator sirf estimate deta hai.'], ['SIP kab start karna chahiye?', 'Jitni jaldi start, compounding ko utna zyada time milta hai. Amount chhota ho to bhi regular rehna important hai.']],
  },
  {
    slug: 'lumpsum-calculator', id: 'compound', name: 'Lumpsum Calculator', cat: 'Planning',
    desc: 'Ek baar ke investment par compounding se future value kitni hogi.',
    keywords: 'lumpsum calculator, compound interest calculator India, one time investment calculator',
    fields: [['principal', 'Total Investment (₹)', 100000], ['rate', 'Expected Return % (saal)', 12], ['years', 'Saal', 10]],
    calc: (v) => {
      const m = v.principal * Math.pow(1 + v.rate / 100, v.years);
      return [['Principal', fmtINR(v.principal)], ['Est. Returns', fmtINR(m - v.principal)], ['Future Value', fmtINR(m)]];
    },
    formula: 'Future Value = P × (1 + r)^t',
    how: ['Ek baar me kitna invest karna hai wo dalo.', 'Expected return % aur saal dalo.', 'Future value aur returns dekho.'],
    example: '₹1,00,000 lumpsum, 12% expected return, 10 saal: future value lagbhag ₹3,10,585.',
    faqs: [['Lumpsum ya SIP — kaun better hai?', 'Dono ka apna fayda hai. SIP me rupee-cost averaging milta hai, lumpsum me poora paisa pehle din se kaam karta hai. Goal aur cashflow par depend karta hai.'], ['Kya ye return pakka milega?', 'Nahi, market return fix nahi hota. Ye sirf planning estimate hai.']],
  },
  {
    slug: 'cagr-calculator', id: 'cagr', name: 'CAGR Calculator', cat: 'Returns',
    desc: 'Shuruaat aur ant ki value se saalana growth rate (CAGR) nikalo.',
    keywords: 'CAGR calculator, compound annual growth rate calculator India',
    fields: [['start', 'Shuruaat Value (₹)', 100000], ['end', 'Ant Value (₹)', 200000], ['years', 'Saal', 5]],
    calc: (v) => {
      const c = v.start > 0 && v.years > 0 ? (Math.pow(v.end / v.start, 1 / v.years) - 1) * 100 : 0;
      return [['CAGR', fmtPct(c)], ['Total Growth', fmtPct(v.start ? ((v.end - v.start) / v.start) * 100 : 0)], ['Profit', fmtINR(v.end - v.start)]];
    },
    formula: 'CAGR = (Ant Value ÷ Shuruaat Value)^(1 ÷ Saal) − 1',
    how: ['Shuruaat ki value dalo.', 'Ant ki value aur total saal dalo.', 'Saalana average growth rate dekho.'],
    example: '₹1,00,000 se ₹2,00,000, 5 saal me: CAGR lagbhag 14.87% per saal.',
    faqs: [['CAGR aur simple return me kya farak hai?', 'Simple return total growth batata hai, CAGR har saal ki average compound growth batata hai — alag-alag period compare karne ke liye CAGR better hai.'], ['Kya CAGR future return batata hai?', 'Nahi, CAGR sirf past performance ka measure hai. Future alag ho sakta hai.']],
  },
  {
    slug: 'roi-profit-loss-calculator', id: 'roi', name: 'ROI / Profit-Loss Calculator', cat: 'Returns',
    desc: 'Buy-sell price aur quantity se profit/loss aur ROI % nikalo.',
    keywords: 'ROI calculator, profit loss calculator shares, return on investment calculator',
    fields: [['buy', 'Buy Price (₹)', 1000], ['sell', 'Sell Price (₹)', 1150], ['qty', 'Quantity', 50]],
    calc: (v) => {
      const inv = v.buy * v.qty, pl = (v.sell - v.buy) * v.qty;
      return [['Investment', fmtINR(inv)], ['Profit / Loss', fmtINR(pl)], ['ROI', fmtPct(inv ? (pl / inv) * 100 : 0)]];
    },
    formula: 'Profit/Loss = (Sell Price − Buy Price) × Quantity; ROI = Profit ÷ Investment × 100',
    how: ['Buy price aur sell price dalo.', 'Quantity dalo.', 'Profit/loss aur ROI % dekho. Charges alag se brokerage calculator me dekho.'],
    example: 'Buy ₹1,000, sell ₹1,150, quantity 50: profit ₹7,500, ROI 15%.',
    faqs: [['Kya isme brokerage charges included hain?', 'Nahi, ye gross profit/loss hai. Net ke liye brokerage calculator use karo.'], ['ROI negative kab hota hai?', 'Jab sell price buy price se kam ho — matlab loss.']],
  },
  {
    slug: 'brokerage-calculator', id: 'brokerage', name: 'Brokerage Calculator', cat: 'Trading',
    desc: 'Delivery trade ke charges ka estimate — brokerage, STT, exchange charges, GST aur breakeven price.',
    keywords: 'brokerage calculator India, NSE charges calculator, STT calculator, breakeven calculator',
    fields: [['buy', 'Buy Price (₹)', 1000], ['sell', 'Sell Price (₹)', 1050], ['qty', 'Quantity', 100], ['brokerage', 'Brokerage per order (₹)', 20]],
    calc: (v) => {
      const bv = v.buy * v.qty, sv = v.sell * v.qty;
      const stt = (bv + sv) * 0.001, ex = (bv + sv) * 0.0000325, stamp = bv * 0.00015;
      const sebi = (bv + sv) * 0.000001, gst = (v.brokerage * 2 + ex) * 0.18;
      const total = v.brokerage * 2 + stt + ex + stamp + sebi + gst;
      return [['Buy Value', fmtINR(bv)], ['Sell Value', fmtINR(sv)], ['STT (approx)', fmtINR(stt)], ['Total Charges (approx)', fmtINR(total)], ['Net Profit/Loss', fmtINR(sv - bv - total)], ['Breakeven Sell Price', '₹' + fmtNum(v.qty ? (bv + total) / v.qty : 0)]];
    },
    formula: 'Total Charges = Brokerage + STT (0.1% delivery) + Exchange + Stamp Duty + SEBI + GST (approx)',
    how: ['Buy price, sell price aur quantity dalo.', 'Apne broker ki per-order brokerage dalo.', 'Total charges, net profit/loss aur breakeven price dekho.'],
    example: 'Buy ₹1,000, sell ₹1,050, quantity 100, brokerage ₹20/order: charges lagbhag ₹290, net profit lagbhag ₹4,710.',
    faqs: [['Kya charges exact honge?', 'Ye estimate hai. Asli charges broker, segment (delivery/intraday/F&O) aur exchange ke hisab se alag hote hain — contract note me exact charges milte hain.'], ['Breakeven price kya hota hai?', 'Wo sell price jisme charges nikalne ke baad na profit ho na loss.']],
  },
  {
    slug: 'risk-reward-calculator', id: 'riskreward', name: 'Risk-Reward Calculator', cat: 'Trading',
    desc: 'Entry, stop loss aur target se risk-reward ratio, max loss aur max profit nikalo.',
    keywords: 'risk reward calculator, risk to reward ratio calculator trading',
    fields: [['entry', 'Entry Price (₹)', 1000], ['sl', 'Stop Loss (₹)', 950], ['target', 'Target Price (₹)', 1150], ['qty', 'Quantity', 20]],
    calc: (v) => {
      const risk = Math.abs(v.entry - v.sl), rew = Math.abs(v.target - v.entry);
      return [['Risk per Share', fmtINR(risk)], ['Reward per Share', fmtINR(rew)], ['Risk : Reward', '1 : ' + fmtNum(risk ? rew / risk : 0)], ['Max Loss', fmtINR(risk * v.qty)], ['Max Profit', fmtINR(rew * v.qty)]];
    },
    formula: 'Risk : Reward = |Entry − Stop Loss| : |Target − Entry|',
    how: ['Entry price dalo.', 'Stop loss aur target price dalo.', 'Ratio dekho — aam taur par 1:2 ya usse better ratio sikhaya jata hai.'],
    example: 'Entry ₹1,000, stop loss ₹950 (risk ₹50), target ₹1,150 (reward ₹150): ratio 1 : 3.',
    faqs: [['Achha risk-reward ratio kya hota hai?', 'Education me aksar kam se kam 1:2 sikhaya jata hai, taaki kam win-rate par bhi maths kaam kare. Ye koi guarantee nahi hai.'], ['Kya sirf ratio dekhna kaafi hai?', 'Nahi, setup quality, trend aur position sizing bhi utne hi important hain.']],
  },
  {
    slug: 'average-price-calculator', id: 'average', name: 'Average Price Calculator', cat: 'Trading',
    desc: 'Do baar buy karne ke baad average price aur total amount nikalo.',
    keywords: 'stock average calculator, average price calculator shares India',
    fields: [['p1', 'Pehla Buy Price (₹)', 1000], ['q1', 'Pehli Quantity', 50], ['p2', 'Doosra Buy Price (₹)', 900], ['q2', 'Doosri Quantity', 50]],
    calc: (v) => {
      const q = v.q1 + v.q2, amt = v.p1 * v.q1 + v.p2 * v.q2;
      return [['Total Quantity', fmtNum(q, 0)], ['Total Amount', fmtINR(amt)], ['Average Price', '₹' + fmtNum(q ? amt / q : 0)]];
    },
    formula: 'Average Price = (P1×Q1 + P2×Q2) ÷ (Q1 + Q2)',
    how: ['Pehli buy ka price aur quantity dalo.', 'Doosri buy ka price aur quantity dalo.', 'Average price dekho.'],
    example: '50 shares ₹1,000 par aur 50 shares ₹900 par: average price ₹950.',
    faqs: [['Average karna hamesha sahi hai kya?', 'Nahi. Girte hue stock me bina plan average karna risk badha sakta hai. Pehle wajah samjho, phir decide karo.'], ['Broker app me average price alag kyu dikhta hai?', 'Charges aur corporate actions ki wajah se thoda farak aa sakta hai.']],
  },
  {
    slug: 'stock-quantity-calculator', id: 'quantity', name: 'Stock Quantity Calculator', cat: 'Trading',
    desc: 'Budget aur share price se kitne share aayenge, kitna paisa lagega aur kitna bachega.',
    keywords: 'how many shares can I buy calculator, stock quantity calculator India',
    fields: [['budget', 'Budget (₹)', 50000], ['price', 'Share Price (₹)', 1250]],
    calc: (v) => {
      const q = v.price > 0 ? Math.floor(v.budget / v.price) : 0;
      return [['Quantity', fmtNum(q, 0)], ['Use Hoga', fmtINR(q * v.price)], ['Bacha Hua', fmtINR(v.budget - q * v.price)]];
    },
    formula: 'Quantity = Budget ÷ Share Price (neeche round)',
    how: ['Apna budget dalo.', 'Share ka price dalo.', 'Quantity aur bacha hua amount dekho.'],
    example: 'Budget ₹50,000, share price ₹1,250: 40 shares, poora ₹50,000 use hoga.',
    faqs: [['Kya charges bhi budget me rakhne chahiye?', 'Haan, brokerage aur charges ke liye thoda buffer rakho.'], ['Fractional share milta hai kya India me?', 'Indian market me aam taur par poora share hi kharida jata hai, isliye quantity neeche round hoti hai.']],
  },
  {
    slug: 'dividend-yield-calculator', id: 'dividend', name: 'Dividend Yield Calculator', cat: 'Returns',
    desc: 'Dividend per share aur share price se dividend yield % aur total dividend nikalo.',
    keywords: 'dividend yield calculator India, dividend calculator shares',
    fields: [['price', 'Share Price (₹)', 1000], ['dps', 'Dividend per Share (₹)', 25], ['qty', 'Quantity', 100]],
    calc: (v) => [['Dividend Yield', fmtPct(v.price ? (v.dps / v.price) * 100 : 0)], ['Total Dividend', fmtINR(v.dps * v.qty)], ['Investment', fmtINR(v.price * v.qty)]],
    formula: 'Dividend Yield = Dividend per Share ÷ Share Price × 100',
    how: ['Share price dalo.', 'Company ne per share kitna dividend diya wo dalo.', 'Yield % aur total dividend dekho.'],
    example: 'Share price ₹1,000, dividend ₹25 per share: yield 2.5%. 100 shares par ₹2,500 dividend.',
    faqs: [['Kya dividend har saal milta hai?', 'Nahi, dividend company ke profit aur board ke decision par depend karta hai — guarantee nahi hoti.'], ['Dividend par tax lagta hai kya?', 'Haan, dividend income par tax rules lagte hain. Apne CA se confirm karo.']],
  },
  {
    slug: 'emi-calculator', id: 'emi', name: 'EMI Calculator', cat: 'Planning',
    desc: 'Loan amount, interest rate aur time se monthly EMI aur total interest nikalo.',
    keywords: 'EMI calculator India, loan EMI calculator, home loan EMI calculator',
    fields: [['loan', 'Loan Amount (₹)', 500000], ['rate', 'Interest Rate % (saal)', 9], ['years', 'Saal', 5]],
    calc: (v) => {
      const r = v.rate / 1200, n = v.years * 12;
      const emi = r > 0 ? (v.loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : n ? v.loan / n : 0;
      return [['Monthly EMI', fmtINR(emi)], ['Total Payment', fmtINR(emi * n)], ['Total Interest', fmtINR(emi * n - v.loan)]];
    },
    formula: 'EMI = P × r × (1 + r)^n ÷ [(1 + r)^n − 1], r = monthly rate, n = total months',
    how: ['Loan amount dalo.', 'Saalana interest rate aur loan ke saal dalo.', 'Monthly EMI aur total interest dekho.'],
    example: '₹5,00,000 loan, 9% rate, 5 saal: EMI lagbhag ₹10,379 per month.',
    faqs: [['EMI me processing fee included hai kya?', 'Nahi, bank ki fees aur insurance alag ho sakte hain.'], ['Loan jaldi band karne se fayda hota hai kya?', 'Prepayment se total interest kam hota hai, lekin bank ke prepayment charges check karo.']],
  },
  {
    slug: 'fd-calculator', id: 'fd', name: 'FD Calculator', cat: 'Planning',
    desc: 'Fixed deposit ki maturity value aur interest — quarterly compounding ke saath.',
    keywords: 'FD calculator India, fixed deposit maturity calculator',
    fields: [['principal', 'Deposit (₹)', 100000], ['rate', 'Interest Rate % (saal)', 7], ['years', 'Saal', 5]],
    calc: (v) => {
      const m = v.principal * Math.pow(1 + v.rate / 400, 4 * v.years);
      return [['Maturity Value', fmtINR(m)], ['Interest', fmtINR(m - v.principal)]];
    },
    formula: 'Maturity = P × (1 + r ÷ 400)^(4 × Saal) — quarterly compounding',
    how: ['Deposit amount dalo.', 'Bank ka FD rate aur saal dalo.', 'Maturity value dekho.'],
    example: '₹1,00,000 FD, 7% rate, 5 saal: maturity lagbhag ₹1,41,478.',
    faqs: [['FD interest par tax lagta hai kya?', 'Haan, FD interest taxable hota hai aur TDS bhi kat sakta hai.'], ['Senior citizen ko zyada rate milta hai kya?', 'Aksar banks senior citizens ko 0.5% tak extra rate dete hain — bank se confirm karo.']],
  },
  {
    slug: 'rd-calculator', id: 'rd', name: 'RD Calculator', cat: 'Planning',
    desc: 'Recurring deposit me monthly jama par maturity value ka estimate.',
    keywords: 'RD calculator India, recurring deposit calculator',
    fields: [['monthly', 'Monthly Deposit (₹)', 5000], ['rate', 'Interest Rate % (saal)', 7], ['years', 'Saal', 5]],
    calc: (v) => {
      const n = v.years * 12, r = v.rate / 1200;
      const m = r > 0 ? v.monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : v.monthly * n;
      return [['Total Deposit', fmtINR(v.monthly * n)], ['Maturity Value', fmtINR(m)], ['Interest', fmtINR(m - v.monthly * n)]];
    },
    formula: 'Maturity ≈ Monthly × ({[1 + i]^n − 1} ÷ i) × (1 + i) — estimate',
    how: ['Har mahine kitna jama karoge wo dalo.', 'RD rate aur saal dalo.', 'Maturity estimate dekho.'],
    example: '₹5,000 monthly RD, 7% rate, 5 saal: deposit ₹3,00,000, maturity lagbhag ₹3,59,000.',
    faqs: [['RD aur SIP me kya farak hai?', 'RD bank deposit hai, return lagbhag fix. SIP market-linked hai, return fix nahi lekin lambe time me growth ki sambhavna zyada hoti hai.'], ['RD beech me band kar sakte hain kya?', 'Haan, lekin bank penalty/ kam interest de sakta hai.']],
  },
  {
    slug: 'swp-calculator', id: 'swp', name: 'SWP Calculator', cat: 'Planning',
    desc: 'Corpus se har mahine paisa nikalne (SWP) ke baad kitna balance bachega.',
    keywords: 'SWP calculator, systematic withdrawal plan calculator India',
    fields: [['corpus', 'Shuruaat Corpus (₹)', 1000000], ['withdraw', 'Monthly Withdrawal (₹)', 8000], ['rate', 'Expected Return % (saal)', 10], ['years', 'Saal', 10]],
    calc: (v) => {
      let bal = v.corpus;
      const r = v.rate / 1200;
      for (let i = 0; i < v.years * 12; i++) { bal = bal * (1 + r) - v.withdraw; if (bal < 0) { bal = 0; break; } }
      return [['Total Nikala', fmtINR(v.withdraw * v.years * 12)], ['Bacha Hua Balance', fmtINR(bal)]];
    },
    formula: 'Har mahine: Balance = Balance × (1 + monthly rate) − Withdrawal',
    how: ['Shuruaat ka corpus dalo.', 'Monthly withdrawal aur expected return dalo.', 'Kitne saal baad kitna bachega dekho.'],
    example: '₹10,00,000 corpus, ₹8,000 monthly withdrawal, 10% expected return, 10 saal: nikala ₹9,60,000, balance bhi bacha rehta hai (estimate).',
    faqs: [['SWP me return guarantee hota hai kya?', 'Nahi, mutual fund SWP market-linked hai. Return kam ho to corpus jaldi khatm ho sakta hai.'], ['SWP kis ke liye useful hai?', 'Retirement me regular income chahiye ho to SWP ek option hai — tax aur risk samajh kar decide karo.']],
  },
  {
    slug: 'step-up-sip-calculator', id: 'stepupsip', name: 'Step-up SIP Calculator', cat: 'Planning',
    desc: 'Har saal SIP amount badhane (step-up) par maturity kitni hogi.',
    keywords: 'step up SIP calculator, SIP step up calculator India',
    fields: [['monthly', 'Monthly SIP (₹)', 5000], ['stepup', 'Saalana Step-up %', 10], ['rate', 'Expected Return % (saal)', 12], ['years', 'Saal', 15]],
    calc: (v) => {
      let bal = 0, inv = 0, amt = v.monthly;
      const r = v.rate / 1200;
      for (let y = 0; y < v.years; y++) { for (let m = 0; m < 12; m++) { bal = (bal + amt) * (1 + r); inv += amt; } amt *= 1 + v.stepup / 100; }
      return [['Total Invested', fmtINR(inv)], ['Maturity Value', fmtINR(bal)], ['Est. Returns', fmtINR(bal - inv)]];
    },
    formula: 'Har saal SIP amount step-up % se badhta hai, compounding monthly hoti hai',
    how: ['Shuruaat ki monthly SIP dalo.', 'Har saal kitna % badhaoge wo dalo.', 'Expected return aur saal dalo, maturity dekho.'],
    example: '₹5,000 SIP, 10% saalana step-up, 12% expected return, 15 saal: normal SIP se kaafi zyada corpus banta hai (estimate).',
    faqs: [['Step-up SIP ka fayda kya hai?', 'Salary badhne ke saath investment bhi badhta hai, isliye goal jaldi poora hota hai.'], ['Kya step-up kabhi bhi band kar sakte hain?', 'Haan, mutual fund me SIP amount badalna/ghatana aam taur par possible hai.']],
  },
  {
    slug: 'inflation-calculator', id: 'inflation', name: 'Inflation Calculator', cat: 'Planning',
    desc: 'Mehngai (inflation) ke baad aaj ke paise ki future me keemat kitni hogi.',
    keywords: 'inflation calculator India, mehngai calculator, future value inflation',
    fields: [['amount', 'Aaj ki Amount (₹)', 100000], ['rate', 'Inflation % (saal)', 6], ['years', 'Saal', 10]],
    calc: (v) => {
      const f = Math.pow(1 + v.rate / 100, v.years);
      return [['Future me Chahiye', fmtINR(v.amount * f)], ['Aaj ki Value Future me', fmtINR(v.amount / f)]];
    },
    formula: 'Future Cost = Aaj ki Amount × (1 + Inflation%)^Saal',
    how: ['Aaj ki amount dalo.', 'Inflation % aur saal dalo.', 'Future me utni hi cheez ke liye kitna chahiye dekho.'],
    example: 'Aaj ke ₹1,00,000, 6% inflation, 10 saal baad: wahi cheez lagbhag ₹1,79,085 ki hogi.',
    faqs: [['Inflation se bachne ke liye kya karein?', 'Paisa sirf cash me rakhne se uski value ghat ti hai. Long-term goals ke liye inflation se zyada growth wale options samajh kar choose karo — risk bhi samjho.'], ['India me inflation kitna hota hai?', 'Saal-dar-saal badalta hai, aam taur par 4–7% ke aas-paas rehta hai.']],
  },
  {
    slug: 'retirement-goal-sip-calculator', id: 'goal', name: 'Retirement / Goal SIP Calculator', cat: 'Planning',
    desc: 'Goal amount ke liye har mahine kitni SIP chahiye — retirement ya koi bhi bada goal.',
    keywords: 'retirement calculator India, goal SIP calculator, crorepati calculator',
    fields: [['goal', 'Goal Amount (₹)', 10000000], ['rate', 'Expected Return % (saal)', 12], ['years', 'Saal', 20]],
    calc: (v) => {
      const r = v.rate / 1200, n = v.years * 12;
      const sip = r > 0 ? (v.goal * r) / ((Math.pow(1 + r, n) - 1) * (1 + r)) : n ? v.goal / n : 0;
      return [['Monthly SIP Chahiye', fmtINR(sip)], ['Total Invested', fmtINR(sip * n)]];
    },
    formula: 'Monthly SIP = Goal × i ÷ ({[1 + i]^n − 1} × (1 + i))',
    how: ['Goal amount dalo (jaise ₹1 crore).', 'Expected return % aur kitne saal hain wo dalo.', 'Monthly SIP kitni chahiye dekho.'],
    example: '₹1 crore goal, 12% expected return, 20 saal: monthly SIP lagbhag ₹10,109.',
    faqs: [['Kya goal amount inflation ke hisab se badhana chahiye?', 'Haan, lambe goal ke liye inflation jod kar goal rakho, warna paisa kam pad sakta hai.'], ['Return kam aaya to kya hoga?', 'Goal miss ho sakta hai — isliye time-time par review karke SIP badhana achhi aadat hai.']],
  },
  {
    slug: 'pe-eps-roe-roce-calculator', id: 'ratios', name: 'PE / EPS / ROE / ROCE Calculator', cat: 'Research',
    desc: 'Company ke basic fundamental ratios — PE, ROE, ROCE, Debt-Equity, Market Cap, Price-Book. Khud ke numbers dalo, koi live data nahi.',
    keywords: 'PE ratio calculator, ROE calculator, ROCE calculator, fundamental ratio calculator',
    fields: [['price', 'Share Price (₹)', 1000], ['eps', 'EPS (₹)', 50], ['netProfit', 'Net Profit (₹ Cr)', 500], ['equity', 'Equity (₹ Cr)', 2500], ['ebit', 'EBIT (₹ Cr)', 700], ['capital', 'Capital Employed (₹ Cr)', 4000], ['debt', 'Total Debt (₹ Cr)', 1000], ['shares', 'Shares Outstanding (Cr)', 10], ['book', 'Book Value per Share (₹)', 400]],
    calc: (v) => [
      ['P/E Ratio', fmtNum(v.eps ? v.price / v.eps : 0)],
      ['ROE', fmtPct(v.equity ? (v.netProfit / v.equity) * 100 : 0)],
      ['ROCE', fmtPct(v.capital ? (v.ebit / v.capital) * 100 : 0)],
      ['Debt / Equity', fmtNum(v.equity ? v.debt / v.equity : 0)],
      ['Market Cap', fmtINR(v.price * v.shares * 10000000)],
      ['Price / Book', fmtNum(v.book ? v.price / v.book : 0)],
    ],
    formula: 'PE = Price ÷ EPS; ROE = Net Profit ÷ Equity; ROCE = EBIT ÷ Capital Employed',
    how: ['Company ki annual report / results se numbers lo.', 'Price, EPS, profit, equity jaise numbers dalo.', 'Ratios dekho aur same sector ki companies se compare karo.'],
    example: 'Price ₹1,000, EPS ₹50: PE ratio 20. Net profit ₹500 Cr, equity ₹2,500 Cr: ROE 20%.',
    faqs: [['Achha PE ratio kitna hota hai?', 'Sector par depend karta hai. Sirf PE dekh kar share sasta/mehenga nahi keh sakte — growth aur quality bhi dekho.'], ['ROE aur ROCE me kya farak hai?', 'ROE sirf shareholders ke paise par return batata hai, ROCE total capital (debt + equity) par. Dono saath dekhna better hai.']],
  },
  {
    slug: 'fibonacci-calculator', id: 'fibonacci', name: 'Fibonacci Calculator', cat: 'Trading',
    desc: 'High-low price se Fibonacci retracement levels (23.6%, 38.2%, 50%, 61.8%, 78.6%) nikalo.',
    keywords: 'Fibonacci calculator, Fibonacci retracement levels calculator trading',
    fields: [['high', 'High Price (₹)', 1200], ['low', 'Low Price (₹)', 1000]],
    calc: (v) => {
      const d = v.high - v.low;
      return [23.6, 38.2, 50, 61.8, 78.6].map((p) => [p + '% Level', '₹' + fmtNum(v.high - (d * p) / 100)]);
    },
    formula: 'Level = High − (High − Low) × Fibonacci %',
    how: ['Recent swing ka high price dalo.', 'Swing ka low price dalo.', 'Retracement levels dekho — ye sirf reference zones hain.'],
    example: 'High ₹1,200, low ₹1,000: 61.8% level lagbhag ₹1,076.40.',
    faqs: [['Kya price Fibonacci level par rukta hi hai?', 'Nahi, ye sirf ek technical reference hai. Koi level guarantee nahi deta — risk management hamesha rakho.'], ['Fibonacci kis timeframe par use karein?', 'Jis timeframe par trade plan hai, usi ke swing high-low lo.']],
  },
  {
    slug: 'capital-gains-tax-calculator', id: 'tax', name: 'Capital Gains Tax Calculator', cat: 'Trading',
    desc: 'Equity shares par LTCG / STCG tax ka rough estimate. Tax rules badalte rehte hain — final ke liye CA se confirm karo.',
    keywords: 'capital gains tax calculator India, LTCG STCG calculator shares',
    fields: [['gain', 'Capital Gain (₹)', 200000], ['type', '1 = Long Term, 0 = Short Term', 1]],
    calc: (v) => {
      const tax = v.type >= 1 ? Math.max(0, v.gain - 125000) * 0.125 : v.gain * 0.2;
      return [['Estimated Tax', fmtINR(tax)], ['Tax ke Baad Gain', fmtINR(v.gain - tax)]];
    },
    formula: 'LTCG ≈ (Gain − ₹1.25 lakh exemption) × 12.5%; STCG ≈ Gain × 20% (rough estimate)',
    how: ['Total capital gain dalo.', 'Long term (1 saal se zyada) ho to 1, short term ho to 0 dalo.', 'Estimated tax dekho.'],
    example: 'Long term gain ₹2,00,000: exemption ke baad ₹75,000 par 12.5% = lagbhag ₹9,375 tax (cess/surcharge alag).',
    faqs: [['Kya ye tax exact hai?', 'Nahi, ye rough estimate hai. Cess, surcharge aur rule changes se farak padta hai — ITR ke liye CA se confirm karo.'], ['Long term aur short term ka matlab kya hai?', 'Equity shares 1 saal se zyada hold karo to long term, usse kam to short term mana jata hai.']],
  },
];

export const CALCULATOR_CATEGORIES = ['All', 'Trading', 'Planning', 'Returns', 'Research'];

export const getCalculator = (slug) => CALCULATORS.find((c) => c.slug === slug);
