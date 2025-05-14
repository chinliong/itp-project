// LoginPage.tsx (client component)
"use client";

import { useState } from "react";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/lib/firebase"; // Import db
import { doc, updateDoc } from "firebase/firestore"; // Import updateDoc
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async () => {
    try {
      setError("");
      schema.parse({ email, password });

      const result = await signInWithEmailAndPassword(auth, email, password);
      const user = result.user;

      // Update "updatedAt" on login
      if (user) {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
          updatedAt: new Date(),
        });
      }

      const token = await result.user.getIdToken();

      const res = await fetch("/api/sessionLogin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("❌ Session login failed:", text);
        throw new Error(`Session login failed: ${text}`);
      }

      router.push("/konvatest");
    } catch (err: any) {
      console.error("💥 Login error:", err);
      if (err.name === "ZodError") {
        setError(err.errors[0].message);
      } else {
        setError(err.message);
      }
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 space-y-6">
      <h2 className="text-2xl font-bold">🔐 Login to NutriSnap</h2>
      <Input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}

      <Button className="w-full" onClick={handleLogin}>
        Login
      </Button>

      <p className="text-sm text-muted-foreground text-center">
        Don’t have an account?{" "}
        <button
          onClick={() => router.push("/register")}
          className="text-blue-600 underline"
        >
          Register here
        </button>
      </p>
    </main>
  );
}