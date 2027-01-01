import { useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getPurchaseAmount, isPaidPurchase } from "../../utils/payments";

function purchaseDate(student) {
  const raw = student.purchasedAt || student.createdAt;
  if (!raw) return null;
  if (typeof raw?.toDate === "function") return raw.toDate();
  if (typeof raw?.seconds === "number") return new Date(raw.seconds * 1000);
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default function DashboardCharts({
  students,
  modules,
  totalRevenue,
}) {
  const paidStudents = students.filter(isPaidPurchase).length;

  const paymentPercent =
    students.length === 0
      ? 0
      : Math.round((paidStudents / students.length) * 100);

  const revenueTarget = 10000000;

  const revenuePercent = Math.min(
    Math.round((totalRevenue / revenueTarget) * 100),
    100
  );

  const moduleTarget = 100;

  const modulePercent = Math.min(
    Math.round((modules.length / moduleTarget) * 100),
    100
  );

  // Real monthly trend from purchase records (paid revenue + enrollments).
  const monthlyData = useMemo(() => {
    const buckets = new Map();
    students.forEach((student) => {
      const date = purchaseDate(student);
      if (!date) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!buckets.has(key)) {
        buckets.set(key, {
          month: date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
          sortKey: key,
          revenue: 0,
          enrollments: 0,
          paid: 0,
        });
      }
      const bucket = buckets.get(key);
      bucket.enrollments += 1;
      if (isPaidPurchase(student)) {
        bucket.paid += 1;
        bucket.revenue += getPurchaseAmount(student);
      }
    });
    return [...buckets.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [students]);

  return (
    <>
    <div className="grid lg:grid-cols-3 gap-6 mb-6">

      {/* Revenue Progress */}
      <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-black uppercase tracking-wider text-yellow-400">
            Revenue Progress
          </h2>
          <span className="text-xs font-bold text-zinc-400">{revenuePercent}%</span>
        </div>

        <div className="w-full bg-zinc-900 border border-white/5 rounded-full h-3.5 p-0.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-emerald-600 to-green-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]"
            style={{
              width: `${revenuePercent}%`,
            }}
          />
        </div>

        <div className="mt-5 flex items-baseline justify-between">
          <p className="text-2xl font-black text-white tracking-tight">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            Target: ₹{revenueTarget.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      {/* Successful Payments */}
      <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-black uppercase tracking-wider text-yellow-400">
            Successful Payments
          </h2>
          <span className="text-xs font-bold text-zinc-400">{paymentPercent}%</span>
        </div>

        <div className="w-full bg-zinc-900 border border-white/5 rounded-full h-3.5 p-0.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-600 to-cyan-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
            style={{
              width: `${paymentPercent}%`,
            }}
          />
        </div>

        <div className="mt-5 flex items-baseline justify-between">
          <p className="text-2xl font-black text-white tracking-tight">
            {paidStudents} <span className="text-xs text-zinc-400 font-normal">/ {students.length} Students</span>
          </p>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            Paid Status
          </span>
        </div>
      </div>

      {/* Course Progress */}
      <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-black uppercase tracking-wider text-yellow-400">
            Course Masterclass
          </h2>
          <span className="text-xs font-bold text-zinc-400">{modulePercent}%</span>
        </div>

        <div className="w-full bg-zinc-900 border border-white/5 rounded-full h-3.5 p-0.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(250,204,21,0.4)]"
            style={{
              width: `${modulePercent}%`,
            }}
          />
        </div>

        <div className="mt-5 flex items-baseline justify-between">
          <p className="text-2xl font-black text-white tracking-tight">
            {modules.length} <span className="text-xs text-zinc-400 font-normal">Modules Active</span>
          </p>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            Target: {moduleTarget}
          </span>
        </div>
      </div>

    </div>

    <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl mb-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 className="text-sm font-black uppercase tracking-wider text-yellow-400">
          Monthly Revenue & Enrollments
        </h2>
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
          Paid payments only
        </span>
      </div>
      <p className="text-xs text-zinc-500 font-light mb-5">
        Built from actual purchase records. Months with no purchases are not shown.
      </p>
      {monthlyData.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-500 font-light">
          No dated purchase records yet — the chart will appear as enrollments come in.
        </p>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlyData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#a1a1aa", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                yAxisId="revenue"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                width={72}
              />
              <YAxis
                yAxisId="count"
                orientation="right"
                allowDecimals={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={32}
              />
              <Tooltip
                contentStyle={{ background: "#09090b", border: "1px solid rgba(250,204,21,0.3)", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "#facc15", fontWeight: 800 }}
                formatter={(value, name) =>
                  name === "Revenue (paid)" ? [`₹${Number(value).toLocaleString("en-IN")}`, name] : [value, name]
                }
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar yAxisId="revenue" dataKey="revenue" name="Revenue (paid)" fill="#eab308" radius={[6, 6, 0, 0]} maxBarSize={44} />
              <Line yAxisId="count" type="monotone" dataKey="enrollments" name="Enrollments" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line yAxisId="count" type="monotone" dataKey="paid" name="Paid" stroke="#4ade80" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
    </>
  );
}