"use client";

import { useState } from "react";
import LogoutButton from "@/components/LogoutButton";

export default function MacrosPage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      setImagePreview(reader.result as string);
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/estimate-macros-gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64 }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unknown error");
        setResults(data.items);
      } catch (err: any) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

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
          NutriSnap
        </h1>
        <LogoutButton />
      </div>

      {/* Main Card */}
      <div className="w-full max-w-4xl bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 p-10 space-y-6">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-center">
          Estimate Food Macros (Gemini)
        </h2>

        {/* Upload Input */}
        <input
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4
            file:rounded-full file:border-0 file:text-sm file:font-semibold
            file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />

        {/* Preview */}
        {imagePreview && (
          <div className="mt-6">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full max-h-96 object-contain rounded-xl border shadow-md"
            />
          </div>
        )}

        {/* Loading & Error */}
        {loading && (
          <p className="text-blue-600 font-semibold text-center">
            🔍 Analyzing image with Gemini...
          </p>
        )}
        {error && (
          <p className="text-red-500 font-medium text-center">{error}</p>
        )}

        {/* Results */}
        {results.length > 0 && (
          <div className="pt-6">
            <h3 className="text-2xl font-semibold mb-4 text-center text-gray-800">
              Detected Items:
            </h3>
            <div className="space-y-4">
              {results.map((item, i) => (
                <div
                  key={i}
                  className="bg-white border rounded-xl p-5 shadow-sm hover:shadow-lg transition"
                >
                  <p className="font-bold text-lg text-purple-700">
                    {item.item}
                  </p>
                  <p className="text-sm text-gray-500 mb-2">
                    Portion: {item.portion}
                  </p>
                  <ul className="text-sm space-y-1 text-gray-700">
                    <li>🍽️ Calories: {item.macros.calories} kcal</li>
                    <li>💪 Protein: {item.macros.protein} g</li>
                    <li>🌾 Carbs: {item.macros.carbs} g</li>
                    <li>🧈 Fat: {item.macros.fat} g</li>
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
