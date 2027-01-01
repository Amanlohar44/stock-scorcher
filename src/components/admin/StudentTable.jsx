import { useState } from "react";
import { FaUserGraduate, FaSearch, FaCheckCircle, FaTimesCircle, FaEnvelope } from "react-icons/fa";
import { getPurchaseAmount, isPaidPurchase } from "../../utils/payments";

export default function StudentTable({
  students,
  search,
  setSearch,
}) {
  const [statusFilter, setStatusFilter] = useState("all"); // all | paid | pending
  const query = search.trim().toLowerCase();
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      !query ||
      [student.email, student.paymentId, student.courseName, student.plan]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "paid" ? isPaidPurchase(student) : !isPaidPurchase(student));
    return matchesSearch && matchesStatus;
  });

  const pendingStudents = students.filter((student) => !isPaidPurchase(student));
  const pendingAmount = pendingStudents.reduce(
    (sum, student) => sum + getPurchaseAmount(student),
    0
  );

  return (
    <div className="bg-zinc-950 border border-yellow-500/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl sm:text-2xl font-black text-yellow-400 uppercase tracking-wider flex items-center gap-2">
          <FaUserGraduate size={22} /> Enrolled Students ({students.length})
        </h2>
      </div>

      {pendingStudents.length > 0 && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4">
          <p className="text-xs sm:text-sm font-bold text-amber-300">
            ⏳ {pendingStudents.length} pending payment{pendingStudents.length === 1 ? "" : "s"} — ₹{pendingAmount.toLocaleString("en-IN")} yet to be collected
          </p>
          <p className="text-[11px] text-amber-200/70 font-light">
            Use the reminder button on a pending row to email the student.
          </p>
        </div>
      )}

      <div className="mb-6 relative">
        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500">
          <FaSearch size={16} />
        </span>
        <input
          type="text"
          placeholder="Search by email, payment ID, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-black border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white focus:border-yellow-400 outline-none transition-all shadow-inner"
        />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All (${students.length})` },
          { key: "paid", label: `Paid (${students.filter(isPaidPurchase).length})` },
          { key: "pending", label: `Pending (${pendingStudents.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-full px-4 py-2 text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              statusFilter === tab.key
                ? "bg-yellow-400 text-black"
                : "bg-black border border-white/10 text-zinc-400 hover:border-yellow-500/40 hover:text-yellow-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <span className="ml-auto text-[11px] font-semibold text-zinc-500">
          Showing {filteredStudents.length} of {students.length}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-xs text-left text-zinc-300">
          <thead className="bg-zinc-900 text-[10px] uppercase font-black text-yellow-400 tracking-wider">
            <tr>
              <th className="px-5 py-4">Student Email</th>
              <th className="px-5 py-4 text-center">Course Price</th>
              <th className="px-5 py-4 text-center">Payment Status</th>
              <th className="px-5 py-4 text-center">Payment ID</th>
              <th className="px-5 py-4 text-center">Enrollment Date</th>
              <th className="px-5 py-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900 font-medium">
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-12 text-zinc-500 font-light">
                  No matching student records found.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => {
                const isPaid = isPaidPurchase(student);
                return (
                  <tr
                    key={student.id}
                    className="hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="px-5 py-4 font-bold text-white">
                      {student.email}
                    </td>

                    <td className="px-5 py-4 text-center font-bold text-emerald-400">
                      ₹{getPurchaseAmount(student).toLocaleString("en-IN")}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isPaid
                            ? "bg-green-500/20 border border-green-500/30 text-green-400 shadow-[0_0_10px_rgba(34,197,94,0.2)]"
                            : "bg-amber-500/20 border border-amber-500/30 text-amber-400"
                        }`}
                      >
                        {isPaid ? <FaCheckCircle size={10} /> : <FaTimesCircle size={10} />}
                        {student.paymentStatus || "Pending"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-center font-mono text-[11px] text-zinc-400">
                      {student.paymentId || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-center text-zinc-400">
                      {student.purchasedAt
                        ? new Date(student.purchasedAt).toLocaleDateString()
                        : "-"}
                    </td>

                    <td className="px-5 py-4 text-center">
                      {!isPaid && student.email ? (
                        <a
                          href={`mailto:${student.email}?subject=${encodeURIComponent("Stock Scorcher — Complete Your Enrollment")}&body=${encodeURIComponent(
                            `Hi,\n\nYour Stock Scorcher enrollment payment of ₹${getPurchaseAmount(student).toLocaleString("en-IN")} is still pending. You can complete it anytime from your dashboard at stockscorcher.com to unlock your course.\n\nIf you need any help, just reply to this email.\n\n— Team Stock Scorcher\nEducational content only, not financial advice.`
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300 hover:bg-amber-400 hover:text-black transition-all"
                        >
                          <FaEnvelope size={10} /> Reminder
                        </a>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}