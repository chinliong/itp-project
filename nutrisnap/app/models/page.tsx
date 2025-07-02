"use client";


import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import LogoutButton from "@/components/LogoutButton";


export default function SelectModelPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen flex flex-col items-center justify-start p-6 bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100">
      {/* Header */}
      <div className="mb-8 w-full max-w-4xl flex justify-between items-center">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
            <svg
              className="w-7 h-7 text-white"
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
          NutriAI
        </h1>
        <LogoutButton />
      </div>

      {/* Model Selection UI */}
      <div className="w-full max-w-4xl bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 p-10 text-center space-y-6">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Choose Your Labeling Model
        </h2>
        <p className="text-gray-600 text-base">
          Select a method to segment your food image for ingredient labeling.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button
            onClick={() => router.push("/konvatest")}
            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg"
          >
            🖍️ Manual Drawing (SAM)
          </Button>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button
            onClick={() => router.push("/mistral-upload")}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg"
          >
            ✨ AI Labeling (Mistral + Florence)
          </Button>
          <Button
            onClick={() => router.push("/gemini-macros")}
            className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg"
          >
            🍽️ Estimate Food Macros (Gemini)
          </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
