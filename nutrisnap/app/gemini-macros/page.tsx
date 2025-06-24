"use client";

import { useState } from 'react';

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
    <div className="max-w-xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Estimate Food Macros from Image (Gemini)</h1>

      <input type="file" accept="image/*" onChange={handleImageChange} />

      {imagePreview && (
        <div className="my-4">
          <img src={imagePreview} alt="Preview" className="w-full max-h-64 object-contain border" />
        </div>
      )}

      {loading && <p className="text-blue-500">Analyzing image with Gemini...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {results.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold mb-2">Detected Items:</h2>
          <div className="space-y-4">
            {results.map((item, i) => (
              <div key={i} className="border rounded p-4 shadow">
                <p className="font-bold text-lg">{item.item}</p>
                <p className="text-sm text-gray-500">Portion: {item.portion}</p>
                <ul className="mt-2 text-sm">
                  <li>Calories: {item.macros.calories} kcal</li>
                  <li>Protein: {item.macros.protein} g</li>
                  <li>Carbs: {item.macros.carbs} g</li>
                  <li>Fat: {item.macros.fat} g</li>
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}