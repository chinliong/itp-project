"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center space-y-6 px-4">
      <h1 className="text-3xl font-bold">👋 Welcome to NutriSnap</h1>

      <div className="flex flex-col gap-4 w-full max-w-xs">
        <Link href="/login">
          <Button className="w-full">🔐 Login</Button>
        </Link>

        <Link href="/register">
          <Button variant="outline" className="w-full">📝 Register</Button>
        </Link>

        <Link href="/konvatest">
          <Button variant="secondary" className="w-full">👤 Continue as Guest</Button>
        </Link>
      </div>
    </main>
  );
}
