"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#f9fafb] to-[#e5e7eb] flex flex-col items-center justify-center px-6">
      <div className="text-center space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-800">🍽️ NutriSnap</h1>
        <p className="text-lg text-gray-600 max-w-xl mx-auto">
          Instantly analyze your food with AI. Snap. Scan. Know.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-6">
          <Button 
            className="px-6 py-2 text-lg"
            onClick={() => router.push("/guest")}
          >
            🚀 Continue as Guest
          </Button>

          <Button 
            variant="outline" 
            className="px-6 py-2 text-lg"
            onClick={() => router.push("/login")}
          >
            🔐 Login with Password
          </Button>
        </div>
      </div>
    </main>
  );
}
