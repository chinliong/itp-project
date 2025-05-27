"use client";

import React, { useState } from "react";

export default function MistralUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [foodItems, setFoodItems] = useState<string[]>([]);
  const [polygons, setPolygons] = useState<any[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setFoodItems([]);
      setPolygons([]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(",")[1];
      setLoading(true);
      try {
        // Step 1: Ask Mistral for food items
        const res1 = await fetch("/api/mistral-detect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64String })
        });
        const data1 = await res1.json();
        const items = data1.items || [];
        setFoodItems(items);

        // Step 2: Send image + food items to Florence2 API
        const res2 = await fetch("/api/florence-segment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64String, items })
        });
        const data2 = await res2.json();
        setPolygons(data2.polygons || []);
      } catch (err) {
        console.error("Upload or segmentation failed", err);
        setFoodItems([]);
        setPolygons([]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">Upload Image for Food Segmentation</h1>
      <input type="file" accept="image/*" onChange={handleFileChange} />
      <button
        onClick={handleUpload}
        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
        disabled={!file || loading}
      >
        {loading ? "Processing…" : "Detect and Segment"}
      </button>

      {foodItems.length > 0 && (
        <div className="mt-4">
          <h2 className="font-semibold">Food Items:</h2>
          <ul className="list-disc list-inside">
            {foodItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {polygons.length > 0 && (
        <div className="mt-4">
          <h2 className="font-semibold">Polygons:</h2>
          <pre className="bg-gray-100 p-2 text-xs overflow-auto max-h-80">
            {JSON.stringify(polygons, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
