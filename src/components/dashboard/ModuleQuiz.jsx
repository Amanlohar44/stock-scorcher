import React, { useMemo, useState } from "react";

// Module ke baad chhota revision quiz (education only — koi tip/call nahi).
// Agar admin ne module document me `quiz` array diya hai
// ([{ question, options: [...], correct: index, why }]) to wahi use hota hai,
// warna module ke title/description ke topic ke hisaab se neeche wala
// ready-made Hindi question bank use hota hai.

const QUIZ_BANK = [
  {
    keywords: ["option", "future", "derivative", "f&o", "fno"],
    questions: [
      {
        question: "Option kharidne wale ka maximum nuksaan aam taur par kitna hota hai?",
        options: ["Unlimited", "Jo premium diya, utna", "Poori capital ka double", "Zero, nuksaan hota hi nahi"],
        correct: 1,
        why: "Option buyer ka risk diye gaye premium tak limited rehta hai, isliye expiry par option bekaar bhi ho sakta hai.",
      },
      {
        question: "Call option ka matlab kya hai?",
        options: [
          "Neeche jaane par fayda ka haq",
          "Upar jaane par fayda ka haq, ek tay price par",
          "Share kharidna compulsory hai",
          "Broker ko diya gaya loan",
        ],
        correct: 1,
        why: "Call option ek tay strike price par kharidne ka haq deta hai, majboori nahi.",
      },
      {
        question: "Futures me leverage ka sabse bada risk kya hai?",
        options: [
          "Profit slow hota hai",
          "Chhota sa ulta move bhi bada nuksaan de sakta hai",
          "Tax zyada lagta hai",
          "Koi risk nahi hota",
        ],
        correct: 1,
        why: "Leverage profit aur nuksaan dono ko bada kar deta hai, isliye position size aur stop-loss aur bhi zaroori ho jata hai.",
      },
      {
        question: "Expiry ke paas option ka premium tezi se kyun girta hai?",
        options: ["Time value kam hoti jaati hai", "Broker band ho jata hai", "Market band rehta hai", "Premium hamesha badhta hai"],
        correct: 0,
        why: "Expiry nazdeek aane par time value (theta decay) premium ko tezi se kam karti hai.",
      },
    ],
  },
  {
    keywords: ["fundamental", "balance sheet", "pe ratio", "p/e", "company analysis", "results"],
    questions: [
      {
        question: "P/E ratio kya batata hai?",
        options: [
          "Company ka karz",
          "Price, company ki per-share kamai ke mukable kitna hai",
          "Dividend kitna milega pakka",
          "Share kal kitna badhega",
        ],
        correct: 1,
        why: "P/E = Price / Earnings per share. Ye valuation samajhne ka ek tool hai, akela faisla nahi.",
      },
      {
        question: "Company ke results me sabse pehle kya dekhna chahiye?",
        options: ["Sirf share price", "Revenue aur profit ka trend", "Social media ki raay", "Sirf dividend"],
        correct: 1,
        why: "Revenue aur profit lagatar badh rahe hain ya nahi, ye business ki sehat ka basic signal hai.",
      },
      {
        question: "Zyada karz (debt) wali company ka risk kyun zyada hota hai?",
        options: [
          "Byaaj ka bojh munafe ko kha sakta hai",
          "Share trade nahi hota",
          "Koi risk nahi hota",
          "Dividend pakka milta hai",
        ],
        correct: 0,
        why: "Mushkil samay me byaaj aur karz ki kisht company par dabav dalti hai.",
      },
      {
        question: "Fundamental analysis ka sahi istemal kya hai?",
        options: [
          "Kal ka price pakka batana",
          "Company ki quality aur valuation samajhna",
          "Tip lena",
          "Chart ki zaroorat khatm karna",
        ],
        correct: 1,
        why: "Fundamentals company samajhne me madad karte hain; koi bhi analysis bhavishya ki guarantee nahi deta.",
      },
    ],
  },
  {
    keywords: ["swing"],
    questions: [
      {
        question: "Swing trading me trade aam taur par kitne samay ke liye hota hai?",
        options: ["Kuch seconds", "Kuch din se kuch hafte", "Hamesha 10 saal", "Sirf ek ghanta"],
        correct: 1,
        why: "Swing trading me price ke kuch din/hafto wale move ko plan karke pakda jata hai, daily chart par zyada dhyan rehta hai.",
      },
      {
        question: "Swing trade lene se pehle checklist me kya hona chahiye?",
        options: [
          "Entry, stop-loss aur target pehle se tay",
          "Sirf dost ki salah",
          "Bina plan ke entry",
          "Sirf news headline",
        ],
        correct: 0,
        why: "Pehle se tay plan hi discipline hai — entry ke baad ghabrahat me faisle galat hote hain.",
      },
      {
        question: "Swing trading me daily chart kyun important hai?",
        options: [
          "Bada trend saaf dikhta hai",
          "Noise zyada hota hai",
          "Chart band rehta hai",
          "Koi fayda nahi",
        ],
        correct: 0,
        why: "Daily timeframe par bada trend aur key levels zyada saaf dikhte hain, chhota noise kam hota hai.",
      },
      {
        question: "Ek swing setup fail ho jaye to sahi kadam kya hai?",
        options: [
          "Stop-loss par bahar nikal kar journal me likhna",
          "Bina soche quantity double karna",
          "Stop-loss hata dena",
          "Udhaar lekar aur kharidna",
        ],
        correct: 0,
        why: "Chhota, pehle se tay nuksaan lena aur usse seekhna hi lambe samay tak tikne ka tarika hai.",
      },
    ],
  },
  {
    keywords: ["journal", "psychology", "discipline", "mindset", "galti"],
    questions: [
      {
        question: "Trading journal ka sabse bada fayda kya hai?",
        options: [
          "Apni dohrayi jaane wali galtiyan dikhai deti hain",
          "Profit guarantee milti hai",
          "Tax bachta hai",
          "Broker khush hota hai",
        ],
        correct: 0,
        why: "Journal me entry ki wajah, emotion aur result likhne se pattern saaf hota hai ki galti kahan ho rahi hai.",
      },
      {
        question: "Lagatar 2-3 trade galat ho jayein to kya karna chahiye?",
        options: [
          "Gusse me bada trade lena (revenge trading)",
          "Break lekar plan dobara check karna",
          "Stop-loss band kar dena",
          "Quantity 5 guna kar dena",
        ],
        correct: 1,
        why: "Revenge trading sabse mehngi galti hai. Break aur review se dimag thanda rehta hai.",
      },
      {
        question: "FOMO ka matlab kya hai?",
        options: [
          "Plan se trade lena",
          "Dusro ko kamata dekh bina plan ke kud padna",
          "Stop-loss lagana",
          "Journal likhna",
        ],
        correct: 1,
        why: "Fear of missing out me liye gaye trade aksar bina risk plan ke hote hain.",
      },
      {
        question: "Discipline ka matlab trading me kya hai?",
        options: [
          "Har din trade karna",
          "Apne likhe hue rules ko har baar follow karna",
          "Sirf bade trade lena",
          "News dekh kar trade karna",
        ],
        correct: 1,
        why: "Rules kagaz par aur amal me ek jaise hon, yahi discipline hai.",
      },
    ],
  },
  {
    keywords: ["position siz", "quantity", "capital management", "money management"],
    questions: [
      {
        question: "Capital ₹50,000 hai aur ek trade me 1% risk ka rule hai, to max risk kitna?",
        options: ["₹5,000", "₹500", "₹50", "₹25,000"],
        correct: 1,
        why: "50,000 ka 1% = ₹500. Pehle risk tay karo, phir quantity nikalo.",
      },
      {
        question: "Quantity nikalne ka sahi formula kya hai?",
        options: [
          "Quantity = Capital / Price",
          "Quantity = Risk amount / (Entry − Stop-loss)",
          "Quantity = Hamesha 100",
          "Quantity = Dost jitni le utni",
        ],
        correct: 1,
        why: "Entry aur stop-loss ka antar jitna bada, quantity utni chhoti — taaki total risk tay seema me rahe.",
      },
      {
        question: "Stop-loss entry se bahut door hai to quantity par kya asar hona chahiye?",
        options: ["Quantity badha do", "Quantity ghata do", "Koi asar nahi", "Trade hi mat lo kabhi"],
        correct: 1,
        why: "Door stop-loss matlab per-share risk zyada, isliye same total risk ke liye quantity kam hogi.",
      },
      {
        question: "Position sizing kyun zaroori hai?",
        options: [
          "Ek galat trade poori capital na kha jaye",
          "Profit pakka ho jata hai",
          "Brokerage kam hota hai",
          "Chart saaf dikhta hai",
        ],
        correct: 0,
        why: "Sahi sizing se galat trade bhi chhota nuksaan deta hai aur aap game me bane rehte ho.",
      },
    ],
  },
  {
    keywords: ["risk", "stop loss", "stop-loss", "stoploss"],
    questions: [
      {
        question: "Stop-loss ka kaam kya hai?",
        options: [
          "Profit guarantee karna",
          "Nuksaan ko pehle se tay seema par rokna",
          "Price ko rokna",
          "Broker ko signal dena",
        ],
        correct: 1,
        why: "Stop-loss galat saabit hone par chhote, tay nuksaan par bahar nikalta hai.",
      },
      {
        question: "Risk : Reward 1:2 ka matlab kya hai?",
        options: [
          "₹100 risk par ₹200 ka sambhavit target",
          "₹200 risk par ₹100 target",
          "Do trade lena hai",
          "Capital double pakka",
        ],
        correct: 0,
        why: "1 hissa risk ke badle 2 hisse ka target plan karna — ye planning hai, guarantee nahi.",
      },
      {
        question: "Ek trade me capital ka kitna risk aam taur par samajhdari mana jata hai?",
        options: ["50%", "100%", "Chhota hissa, jaise 1-2%", "Jitna man kare"],
        correct: 2,
        why: "Chhota risk lene se lagatar kuch galat trade bhi capital ko khatm nahi karte.",
      },
      {
        question: "Trade ulta ja raha hai, stop-loss ko aur door kar dena kaisa hai?",
        options: ["Samajhdari hai", "Galat hai — plan todna hai", "Hamesha sahi hai", "Broker kehta hai to sahi hai"],
        correct: 1,
        why: "Stop-loss door karna tay risk ko badha deta hai aur chhota nuksaan bada ban sakta hai.",
      },
    ],
  },
  {
    keywords: ["support", "resistance", "level"],
    questions: [
      {
        question: "Support level kya hota hai?",
        options: [
          "Jahan price girte-girte rukne ki sambhavna hoti hai",
          "Jahan price hamesha badhta hai",
          "Broker ka office",
          "Market band hone ka samay",
        ],
        correct: 0,
        why: "Support par kharidne wale active hote hain, isliye price wahan ruk sakta hai — pakka nahi, sambhavna hai.",
      },
      {
        question: "Resistance tootne (breakout) ke baad purana resistance aksar kya banta hai?",
        options: ["Naya support", "Hamesha ke liye khatm", "Stop-loss", "Dividend"],
        correct: 0,
        why: "Toota hua resistance aksar support ki tarah kaam karta hai, isey role reversal kehte hain.",
      },
      {
        question: "Support/resistance level zyada mazboot kab mana jata hai?",
        options: [
          "Jab price wahan se kai baar muda ho",
          "Jab level ek hi baar bana ho",
          "Jab news me aaya ho",
          "Jab dost ne bataya ho",
        ],
        correct: 0,
        why: "Jitni baar price ek level ka samman kare, utna hi wo level zyada logon ki nazar me hota hai.",
      },
      {
        question: "Level ke paas trade plan karte waqt sabse zaroori kya hai?",
        options: [
          "Stop-loss pehle se tay rakhna",
          "Bina plan ke entry",
          "Poori capital lagana",
          "Level ko guarantee manna",
        ],
        correct: 0,
        why: "Level toot bhi sakta hai, isliye galat hone par nikalne ka plan pehle se hona chahiye.",
      },
    ],
  },
  {
    keywords: ["price action", "market structure", "pattern", "breakout", "trendline", "chart pattern"],
    questions: [
      {
        question: "Uptrend ki pehchan kya hai?",
        options: [
          "Higher high aur higher low bante rahein",
          "Lower high aur lower low",
          "Price ek jagah ruka rahe",
          "Volume zero ho",
        ],
        correct: 0,
        why: "Har nayi unchai pichli se unchi aur har girawat pichli se unchi — yahi uptrend ka structure hai.",
      },
      {
        question: "Price action ka matlab kya hai?",
        options: [
          "Sirf indicator dekhna",
          "Price ke movement ko padh kar samajhna",
          "News padhna",
          "Tip lena",
        ],
        correct: 1,
        why: "Price action me candle, structure aur levels se market ka vyavhaar samjha jata hai.",
      },
      {
        question: "Breakout ke baad confirmation kyun dekha jata hai?",
        options: [
          "Har breakout asli nahi hota, kuch fake bhi hote hain",
          "Time pass ke liye",
          "Broker kehta hai",
          "Confirmation ki zaroorat nahi",
        ],
        correct: 0,
        why: "Fake breakout me price level tod kar wapas aa jata hai, isliye candle close aur volume dekhna madad karta hai.",
      },
      {
        question: "Sideways market me trend-following setup kyun mushkil hote hain?",
        options: [
          "Price ek range me ghumta hai, saaf direction nahi hoti",
          "Market band hota hai",
          "Candle nahi banti",
          "Volume zyada hota hai",
        ],
        correct: 0,
        why: "Range me upar-neeche ke jhoothe signal zyada aate hain, isliye patience aur range ke kinare important hain.",
      },
    ],
  },
  {
    keywords: ["indicator", "rsi", "macd", "ema", "moving average", "volume", "vwap", "bollinger"],
    questions: [
      {
        question: "RSI ka full form kya hai?",
        options: ["Relative Strength Index", "Rapid Stock Indicator", "Risk System Index", "Return on Stock Investment"],
        correct: 0,
        why: "RSI price movement ki taakat (momentum) napne wala indicator hai.",
      },
      {
        question: "Moving average kya dikhata hai?",
        options: [
          "Ek samay me price ka average, trend samajhne ke liye",
          "Kal ka pakka price",
          "Company ka profit",
          "Broker ka charge",
        ],
        correct: 0,
        why: "Moving average price ko smooth karke trend ki direction saaf dikhata hai.",
      },
      {
        question: "Indicator ke baare me sahi baat kya hai?",
        options: [
          "Indicator hamesha sahi hota hai",
          "Indicator price se banta hai, isliye peeche (lag) kar sakta hai",
          "Indicator tip deta hai",
          "Indicator se risk khatm ho jata hai",
        ],
        correct: 1,
        why: "Zyadatar indicator purane price data se bante hain, isliye inhe price action ke saath jod kar dekho.",
      },
      {
        question: "Breakout ke saath volume badhna kya dikhata hai?",
        options: [
          "Zyada log us move me hissa le rahe hain",
          "Market band hone wala hai",
          "Price girna pakka hai",
          "Kuch nahi",
        ],
        correct: 0,
        why: "Volume badhna move me participation dikhata hai, lekin akela volume guarantee nahi hai.",
      },
    ],
  },
  {
    keywords: ["candlestick", "candle", "chart", "trend", "timeframe"],
    questions: [
      {
        question: "Ek candlestick kya-kya batati hai?",
        options: [
          "Open, High, Low, Close",
          "Sirf closing price",
          "Company ka profit",
          "Kal ka price",
        ],
        correct: 0,
        why: "Candle ka body aur wick milkar us samay ka open, high, low aur close batate hain.",
      },
      {
        question: "Green (bullish) candle ka matlab kya hai?",
        options: [
          "Close, open se upar raha — buyers zyada active the",
          "Price girna pakka hai",
          "Market band hai",
          "Dividend milega",
        ],
        correct: 0,
        why: "Green candle us period me buyers ke dabav ko dikhati hai, aage ka pakka nahi batati.",
      },
      {
        question: "Downtrend ki pehchan kya hai?",
        options: [
          "Higher high, higher low",
          "Lower high, lower low",
          "Price ruka hua",
          "Volume badha hua",
        ],
        correct: 1,
        why: "Har unchai aur har girawat pichli se neechi bane to downtrend hota hai.",
      },
      {
        question: "Bada timeframe (jaise daily) dekhne ka fayda kya hai?",
        options: [
          "Bada trend saaf dikhta hai, noise kam hota hai",
          "Trade jaldi hota hai",
          "Risk khatm ho jata hai",
          "Koi fayda nahi",
        ],
        correct: 0,
        why: "Pehle bada trend samjho, phir chhote timeframe par entry plan karo.",
      },
    ],
  },
  {
    keywords: ["broker", "terminal", "order", "demat", "account"],
    questions: [
      {
        question: "Demat account ka kaam kya hai?",
        options: [
          "Share electronic roop me rakhna",
          "Loan dena",
          "Chart banana",
          "Tax bharna",
        ],
        correct: 0,
        why: "Demat account me aapke share electronic form me surakshit rehte hain; trading account se order lagta hai.",
      },
      {
        question: "Limit order ka matlab kya hai?",
        options: [
          "Jo price mile usi par turant kharidna",
          "Apni tay price ya usse behtar par hi order execute hona",
          "Udhaar par kharidna",
          "Order kabhi execute nahi hota",
        ],
        correct: 1,
        why: "Limit order me price aapke control me rehta hai, lekin order execute hona pakka nahi hota.",
      },
      {
        question: "Market order kab execute hota hai?",
        options: [
          "Turant, us samay ke available price par",
          "Agli subah",
          "Sirf expiry par",
          "Broker ki marzi par",
        ],
        correct: 0,
        why: "Market order turant execute hota hai, price thoda upar-neeche ho sakta hai.",
      },
      {
        question: "Order lagane se pehle kya check karna sabse zaroori hai?",
        options: [
          "Quantity, price aur order type sahi hai ya nahi",
          "Dost online hai ya nahi",
          "News channel kya keh raha hai",
          "Kuch check nahi karna",
        ],
        correct: 0,
        why: "Galat quantity ya order type ek aam aur mehngi beginner galti hai.",
      },
    ],
  },
];

const GENERIC_QUESTIONS = [
  {
    question: "Bull market ka matlab kya hai?",
    options: [
      "Girte price aur nirasha",
      "Badhte price aur aasha ka mahaul",
      "Band market",
      "Sirf ek din ki tezi",
    ],
    correct: 1,
    why: "Bull market me price aam taur par upar ki ore badhte hain aur mahaul positive rehta hai.",
  },
  {
    question: "Nifty 50 kya hai?",
    options: [
      "Ek company",
      "50 badi companiyon ka index",
      "Ek broker",
      "Ek order type",
    ],
    correct: 1,
    why: "Nifty 50 NSE ki 50 badi companiyon ke performance ko dikhane wala index hai.",
  },
  {
    question: "Share kharidne ka matlab kya hai?",
    options: [
      "Company me chhoti hissedari lena",
      "Company ko loan dena pakka byaaj ke saath",
      "Profit ki guarantee lena",
      "Broker ka partner banna",
    ],
    correct: 0,
    why: "Share company me hissedari hai; iska daam upar-neeche hota rehta hai, koi guarantee nahi hoti.",
  },
  {
    question: "Beginner ke liye sabse pehla sahi kadam kya hai?",
    options: [
      "Udhaar lekar trade karna",
      "Seekhna, chhoti shuruaat aur risk plan banana",
      "Tip par poori capital lagana",
      "Roz bada trade karna",
    ],
    correct: 1,
    why: "Pehle seekhna aur risk samajhna hi lambe samay me tikne ka tarika hai.",
  },
];

function sanitizeAdminQuiz(quiz) {
  if (!Array.isArray(quiz)) return null;
  const clean = quiz
    .filter(
      (item) =>
        item &&
        typeof item.question === "string" &&
        Array.isArray(item.options) &&
        item.options.length >= 2 &&
        Number.isInteger(item.correct) &&
        item.correct >= 0 &&
        item.correct < item.options.length
    )
    .map((item) => ({
      question: item.question,
      options: item.options.map(String),
      correct: item.correct,
      why: typeof item.why === "string" ? item.why : "",
    }));
  return clean.length ? clean : null;
}

function pickQuestions(moduleData) {
  const adminQuiz = sanitizeAdminQuiz(moduleData?.quiz);
  if (adminQuiz) return adminQuiz;
  const haystack = `${moduleData?.title || ""} ${moduleData?.name || ""} ${moduleData?.description || ""}`.toLowerCase();
  const match = QUIZ_BANK.find((topic) => topic.keywords.some((word) => haystack.includes(word)));
  return match ? match.questions : GENERIC_QUESTIONS;
}

export default function ModuleQuiz({ moduleData, savedResult, onSave }) {
  const questions = useMemo(() => pickQuestions(moduleData), [moduleData]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;
  const dayLabel = Number(moduleData?.day) || (Number.isInteger(moduleData?.id) ? moduleData.id + 1 : "");

  const handleSubmit = async () => {
    const calculated = questions.reduce(
      (total, question, index) => total + (answers[index] === question.correct ? 1 : 0),
      0
    );
    setScore(calculated);
    setSubmitted(true);
    setSaveError("");

    const percent = Math.round((calculated / questions.length) * 100);
    const result = {
      score: calculated,
      total: questions.length,
      percent,
      bestPercent: Math.max(percent, Number(savedResult?.bestPercent) || 0),
      attempts: (Number(savedResult?.attempts) || 0) + 1,
      passed: percent >= 60 || savedResult?.passed === true,
      lastAttemptAt: new Date().toISOString(),
    };

    if (onSave) {
      setSaving(true);
      try {
        await onSave(result);
      } catch (error) {
        console.error("Quiz result save error:", error);
        setSaveError("Score save nahi ho paya. Internet check karke dobara try karein — aapka result upar dikh raha hai.");
      } finally {
        setSaving(false);
      }
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
    setScore(0);
    setSaveError("");
  };

  return (
    <section className="space-y-4 pt-4" aria-label={`Day ${dayLabel} revision quiz`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-extrabold text-yellow-400">
          📝 Day {dayLabel} Revision Quiz ({questions.length} sawal)
        </h3>
        {savedResult && (
          <span className="text-xs font-bold text-green-400 bg-green-500/10 border border-green-500/30 px-3 py-1.5 rounded-full">
            Best score: {savedResult.bestPercent ?? savedResult.percent ?? 0}% • {savedResult.attempts || 1} attempt
            {(savedResult.attempts || 1) > 1 ? "s" : ""}
          </span>
        )}
      </div>
      <p className="text-zinc-400 text-xs font-light">
        Video/notes ke baad apni samajh check karo. Ye sirf revision ke liye hai — isse course progress ya
        certificate par koi asar nahi padta, aur kitni bhi baar try kar sakte ho.
      </p>

      <div className="space-y-4">
        {questions.map((question, qIndex) => (
          <fieldset
            key={`${question.question}-${qIndex}`}
            className="bg-[#060606] border border-yellow-500/20 rounded-2xl p-5 shadow-lg"
          >
            <legend className="sr-only">{`Sawal ${qIndex + 1}`}</legend>
            <p className="text-sm font-bold text-white">
              <span className="text-yellow-400">Q{qIndex + 1}.</span> {question.question}
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {question.options.map((option, oIndex) => {
                const selected = answers[qIndex] === oIndex;
                const isCorrect = submitted && oIndex === question.correct;
                const isWrongPick = submitted && selected && oIndex !== question.correct;
                return (
                  <button
                    key={`${option}-${oIndex}`}
                    type="button"
                    disabled={submitted}
                    onClick={() => setAnswers((prev) => ({ ...prev, [qIndex]: oIndex }))}
                    aria-pressed={selected}
                    className={`text-left text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl border transition-all ${
                      isCorrect
                        ? "bg-green-500/15 border-green-500 text-green-300"
                        : isWrongPick
                        ? "bg-red-500/15 border-red-500 text-red-300"
                        : selected
                        ? "bg-yellow-400 text-black border-yellow-400"
                        : "bg-zinc-900 border-white/10 text-zinc-300 hover:border-yellow-400/60"
                    } ${submitted ? "cursor-default" : "cursor-pointer"}`}
                  >
                    {option}
                    {isCorrect ? " ✓" : isWrongPick ? " ✗" : ""}
                  </button>
                );
              })}
            </div>
            {submitted && question.why && (
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed">
                <span className="text-yellow-400 font-bold">Samjho:</span> {question.why}
              </p>
            )}
          </fieldset>
        ))}
      </div>

      {!submitted ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!allAnswered}
            className={`px-6 py-3 rounded-xl font-extrabold text-xs transition-all ${
              allAnswered
                ? "bg-yellow-400 text-black hover:bg-yellow-300 cursor-pointer"
                : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
            }`}
          >
            Jawab Check Karo
          </button>
          <span className="text-xs text-zinc-500 font-semibold">
            {answeredCount} / {questions.length} sawal ke jawab diye
          </span>
        </div>
      ) : (
        <div
          className={`rounded-2xl border p-5 ${
            score / questions.length >= 0.6
              ? "bg-green-500/10 border-green-500/40"
              : "bg-yellow-400/10 border-yellow-500/40"
          }`}
          role="status"
        >
          <p className="text-base font-black text-white">
            {score} / {questions.length} sahi
            {score / questions.length >= 0.6
              ? " — Bahut badhiya! Ye din pakka ho gaya 🎉"
              : " — Koi baat nahi, upar ke 'Samjho' points padh kar dobara try karo 💪"}
          </p>
          {saving && <p className="text-xs text-zinc-400 mt-1">Score save ho raha hai…</p>}
          {saveError && <p className="text-xs text-red-300 mt-1">{saveError}</p>}
          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 bg-yellow-400 text-black px-5 py-2.5 rounded-xl font-extrabold text-xs hover:bg-yellow-300 transition-all cursor-pointer"
          >
            Dobara Try Karo
          </button>
        </div>
      )}
    </section>
  );
}
