"use client";

import { useEffect, useState } from "react";
import app from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  const [firebaseStatus, setFirebaseStatus] = useState<"success" | "error" | "loading">("loading");

  useEffect(() => {
    try {
      if (app.name) {
        setFirebaseStatus("success");
      } else {
        setFirebaseStatus("error");
      }
    } catch (err) {
      setFirebaseStatus("error");
    }
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center space-y-4">
      <Link href="/konvatest">
      <Button>Welcome to NutriSnap</Button>
      </Link>
      {firebaseStatus === "loading" && <p className="text-sm text-muted-foreground">Connecting to Firebase...</p>}
      {firebaseStatus === "success" && <p className="text-green-600 text-sm">✅ Firebase connected successfully</p>}
      {firebaseStatus === "error" && <p className="text-red-600 text-sm">❌ Firebase connection failed</p>}
    </main>
  );
}
