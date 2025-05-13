"use client";

import { useState } from "react";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster"
import { useToast } from "@/hooks/use-toast"

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast(); // ✅

  const handleRegister = async () => {
    try {
      setError("");
      schema.parse({ email, password });
      await createUserWithEmailAndPassword(auth, email, password);

      // ✅ Show toast
      toast({
        title: "Registration successful!",
        description: "You can now log in to NutriSnap.",
        duration: 3000,
      });

      // ✅ Redirect after 2s
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      if (err.name === "ZodError") {
        setError(err.errors[0].message);
      } else {
        setError(err.message);
      }
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 space-y-6">
      <h2 className="text-2xl font-bold">📝 Register for NutriSnap</h2>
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
      <Button className="w-full" onClick={handleRegister}>
        Register
      </Button>

      <p className="text-sm text-muted-foreground text-center">
        Already have an account?{" "}
        <button
          onClick={() => router.push("/login")}
          className="text-blue-600 underline"
        >
          Login here
        </button>
      </p>
    </main>
  );
}
