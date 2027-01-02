import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

// Admin pages ke liye sirf login kaafi nahi hai — sirf admin email chalega.
// (Asli data protection Firestore rules + backend admin checks karte hain;
// ye gate normal logged-in student ko admin UI/AI-marketing page se rokta hai.)
const ADMIN_EMAIL = "stockscorcher@gmail.com";

export default function AdminRoute({ children }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  if (user === undefined) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-yellow-400 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-yellow-400" />
        <p className="text-xs sm:text-sm font-black tracking-widest uppercase text-zinc-400 animate-pulse">
          Authenticating Session...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (String(user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
