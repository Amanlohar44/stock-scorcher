import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

// Real partner management backed by the Firestore "partners" collection
// (doc id = partner uid, partnerId field = public SSC referral code).
export default function PartnerManager() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const snapshot = await getDocs(collection(db, "partners"));
        setPartners(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
        setError("Partner data load nahi ho paya.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updatePartner = async (partner, changes) => {
    try {
      await updateDoc(doc(db, "partners", partner.id), changes);
      setPartners((prev) =>
        prev.map((p) => (p.id === partner.id ? { ...p, ...changes } : p))
      );
    } catch (err) {
      console.error(err);
      alert("Update fail ho gaya. Firestore permissions check karein.");
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#0A0A0A] flex justify-center items-center text-[#D4AF37] font-bold">Loading Partner Data...</div>;
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8 border-b border-[#2A2A2A] pb-6">
          <div>
            <h1 className="text-3xl font-bold">Partner <span className="text-[#D4AF37]">Management</span></h1>
            <p className="text-gray-400 mt-1">Approve applications and manage commission %.</p>
          </div>
          <div className="bg-[#141414] border border-[#2A2A2A] px-4 py-2 rounded-lg flex gap-4 text-sm">
            <div>Total Partners: <span className="text-[#D4AF37] font-bold">{partners.length}</span></div>
            <div>Pending Approval: <span className="text-red-400 font-bold">{partners.filter((p) => p.status === "pending").length}</span></div>
          </div>
        </div>
        {error && <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-bold rounded-xl p-4">{error}</div>}
        <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1A1A1A] text-gray-400 text-xs uppercase tracking-wider border-b border-[#2A2A2A]">
                  <th className="p-4 font-semibold">Partner Details</th>
                  <th className="p-4 font-semibold">Performance</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold">Commission (%)</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {partners.length === 0 ? (
                  <tr><td colSpan="5" className="p-8 text-center text-gray-500">No partner applications found.</td></tr>
                ) : partners.map((partner) => (
                  <tr key={partner.id} className="hover:bg-[#1A1A1A] transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-gray-200">{partner.personalInfo?.name || "Partner"}</div>
                      <div className="text-xs text-gray-500 font-mono mt-1">{partner.partnerId}</div>
                      <div className="text-xs text-gray-500">{partner.email}</div>
                      {partner.partnerId && <div className="text-[10px] text-gray-500 font-mono break-all">stockscorcher.com/?ref={partner.partnerId}</div>}
                    </td>
                    <td className="p-4">
                      <div className="text-sm">Sales: <span className="text-[#D4AF37] font-bold">{partner.totalSalesCount || 0}</span></div>
                      <div className="text-xs text-gray-500">₹{(partner.totalEarned || 0).toLocaleString()} earned</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${partner.status === "approved" ? "bg-green-500/20 text-green-500" : partner.status === "pending" ? "bg-orange-500/20 text-orange-400" : "bg-red-500/20 text-red-500"}`}>
                        {partner.status || "pending"}
                      </span>
                    </td>
                    <td className="p-4">
                      <input
                        type="number" min="0" max="100"
                        defaultValue={partner.commissionPercentage || 30}
                        id={`pm-comm-${partner.id}`}
                        className="bg-[#0A0A0A] border border-[#2A2A2A] text-white text-xs rounded p-1 w-16 text-center focus:border-[#D4AF37] outline-none"
                      />
                      <button
                        onClick={() => updatePartner(partner, { commissionPercentage: Number(document.getElementById(`pm-comm-${partner.id}`).value) || 30 })}
                        className="ml-2 bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 text-xs px-2 py-1 rounded"
                      >Save</button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex flex-col gap-2 items-end">
                        {partner.status !== "approved" && (
                          <button onClick={() => updatePartner(partner, { status: "approved" })} className="bg-green-500/20 text-green-500 border border-green-500/50 text-xs px-3 py-1 rounded">Approve</button>
                        )}
                        {partner.status !== "rejected" && (
                          <button onClick={() => updatePartner(partner, { status: "rejected" })} className="bg-red-500/20 text-red-500 border border-red-500/50 text-xs px-3 py-1 rounded">
                            {partner.status === "pending" ? "Reject" : "Suspend"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
