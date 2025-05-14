"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { auth, db } from "@/lib/firebase";                // ← our initialized SDK
import { signInAnonymously } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";

export default function Home() {
  const router = useRouter();
  const [loadingGuest, setLoadingGuest] = useState(false);

  const handleGuest = async () => {
    setLoadingGuest(true);
    try {
      // 1️⃣ Sign in anonymously
      const { user } = await signInAnonymously(auth);

      // 2️⃣ Persist a Firestore record for this anon user
      await setDoc(
        doc(db, "users", user.uid),
        {
          isAnonymous: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // 3️⃣ Grab their ID token
      const token = await user.getIdToken();

      // 4️⃣ Exchange it for your session cookie
      const res = await fetch("/api/sessionLogin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error("Session exchange failed");

      // 5️⃣ Redirect into protected area
      router.push("/konvatest");
    } catch (err) {
      console.error("Guest login error:", err);
      // TODO: surface an error toast here
    } finally {
      setLoadingGuest(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center space-y-6 px-4">
      <h1 className="text-3xl font-bold">👋 Welcome to NutriSnap</h1>

      <div className="flex flex-col gap-4 w-full max-w-xs">
        {/* LOGIN */}
        <Link href="/login">
          <Button className="w-full">🔐 Login</Button>
        </Link>

        {/* REGISTER */}
        <Link href="/register">
          <Button variant="outline" className="w-full">
            📝 Register
          </Button>
        </Link>

        {/* CONTINUE AS GUEST */}
        <Button
          variant="secondary"
          className="w-full"
          onClick={handleGuest}
          disabled={loadingGuest}
        >
          {loadingGuest
            ? "⏳ Continuing as Guest..."
            : "👤 Continue as Guest"}
        </Button>
      </div>
    </main>
  );
}
