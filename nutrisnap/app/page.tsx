/* eslint-disable react/no-unescaped-entities */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { auth, db } from "@/lib/firebase";
import { signInAnonymously } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Loader2, LogIn, UserPlus, User } from "lucide-react";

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
      router.push("/mistral-upload");
    } catch (err) {
      console.error("Guest login error:", err);
      // TODO: surface an error toast here
    } finally {
      setLoadingGuest(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo/Brand Section */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              NutriSnap
            </h1>
            <p className="text-gray-600 mt-2">Snap, Analyze, Nourish</p>
          </div>
          <p className="text-lg text-gray-700 max-w-sm mx-auto">
            Welcome to your nutrition journey. Capture your meals and discover their nutritional value.
          </p>
        </div>

        {/* Action Cards */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 space-y-4 border border-gray-100">
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Get Started</h2>
            <p className="text-gray-600 text-sm mt-1">Choose how you'd like to continue</p>
          </div>

          <div className="space-y-3">
            {/* LOGIN */}
            <Link href="/login" className="block">
              <Button className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg">
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            </Link>

            {/* REGISTER */}
            <Link href="/register" className="block">
              <Button variant="outline" className="w-full h-12 border-2 border-blue-200 hover:border-blue-300 text-blue-600 hover:text-blue-700 font-medium rounded-lg transition-all duration-200 hover:bg-blue-50">
                <UserPlus className="w-4 h-4 mr-2" />
                Create Account
              </Button>
            </Link>

            {/* CONTINUE AS GUEST */}
            <Button
              variant="secondary"
              className="w-full h-12 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-all duration-200"
              onClick={handleGuest}
              disabled={loadingGuest}
            >
              {loadingGuest ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="animate-spin h-4 w-4" />
                  Continuing as Guest...
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <User className="w-4 h-4" />
                  Continue as Guest
                </div>
              )}
            </Button>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-2">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              </svg>
            </div>
            <p className="text-xs text-gray-600 font-medium">Capture</p>
          </div>
          <div className="space-y-2">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <p className="text-xs text-gray-600 font-medium">Analyze</p>
          </div>
          <div className="space-y-2">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <p className="text-xs text-gray-600 font-medium">Nourish</p>
          </div>
        </div>
      </div>
    </main>
  );
}