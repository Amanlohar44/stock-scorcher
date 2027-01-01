import React, { useEffect, useState } from "react";
import { db, auth } from "../../firebase";
import { collection, query, where, getDocs, doc, deleteDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { FaBookOpen, FaStickyNote } from "react-icons/fa";

export default function AllNotesSection() {
  const [notesList, setNotesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => {
    const fetchAllNotes = async () => {
      if (!user) { setLoading(false); return; }
      try {
        const q = query(collection(db, "notes"), where("userId", "==", user.uid));
        const querySnapshot = await getDocs(q);
        const fetched = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })).filter(n => n.content?.trim());
        
        // Sort by lessonId
        fetched.sort((a, b) => a.lessonId - b.lessonId);
        setNotesList(fetched);
      } catch (err) {
        console.error("Error fetching all notes:", err);
        setError("Notes load nahi ho paye. Page refresh karke dobara try karein.");
      }
      setLoading(false);
    };

    fetchAllNotes();
  }, [user]);

  const downloadAllNotes = () => {
    const text = notesList
      .map((n) => `Day ${(Number(n.lessonId) || 0) + 1}\n${"-".repeat(30)}\n${n.content}\n`)
      .join("\n");
    const blob = new Blob([`Stock Scorcher - My Notes\n\n${text}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stock-scorcher-my-notes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteNote = async (note) => {
    try {
      await deleteDoc(doc(db, "notes", note.id));
      setNotesList((prev) => prev.filter((n) => n.id !== note.id));
    } catch (err) {
      console.error("Error deleting note:", err);
      setError("Note delete nahi ho paya. Dobara try karein.");
    }
  };

  if (loading) {
    return (
      <div className="bg-[#060606] border border-yellow-500/20 rounded-3xl p-10 text-center text-yellow-400 font-bold">
        Loading Your Notes...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#060606] border border-yellow-500/30 p-6 sm:p-8 rounded-3xl shadow-xl flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-yellow-400 flex items-center gap-2">
            <FaBookOpen /> My Saved Notes Hub
          </h2>
          <p className="text-zinc-400 text-sm font-light mt-1">
            Yahan aapke sabhi lessons aur days ke likhe hue personal trading notes ek sath dikh rahe hain.
          </p>
        </div>
        {notesList.length > 0 && (
          <button onClick={downloadAllNotes} className="bg-yellow-400 text-black px-4 py-2.5 rounded-xl text-xs font-extrabold hover:bg-yellow-300 transition-all cursor-pointer shrink-0">
            ⬇ Saare Notes Download
          </button>
        )}
      </div>
      {error && <p className="text-red-400 text-sm font-semibold text-center">{error}</p>}

      {notesList.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {notesList.map((note, idx) => (
            <div key={idx} className="bg-[#060606] border border-yellow-500/20 hover:border-yellow-400 p-6 rounded-3xl shadow-xl space-y-3 transition-all">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="px-3 py-1 rounded-full bg-yellow-400/10 text-yellow-400 text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <FaStickyNote /> Day #{note.lessonId + 1}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-[10px] text-zinc-500">
                    {note.updatedAt?.toDate?.() ? new Date(note.updatedAt.toDate()).toLocaleDateString() : "Saved"}
                  </span>
                  <button onClick={() => handleDeleteNote(note)} className="text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer">Delete</button>
                </span>
              </div>
              <p className="text-zinc-300 text-sm whitespace-pre-wrap font-light leading-relaxed bg-zinc-900/50 p-4 rounded-2xl border border-white/5">
                {note.content}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#060606] border border-yellow-500/20 rounded-3xl p-12 text-center space-y-3">
          <div className="text-4xl">📝</div>
          <h3 className="text-lg font-bold text-white">No Notes Saved Yet</h3>
          <p className="text-zinc-400 text-xs">Jab aap video dekhte waqt notes likhkar save karenge, toh wo yahan show honge.</p>
        </div>
      )}
    </div>
  );
}