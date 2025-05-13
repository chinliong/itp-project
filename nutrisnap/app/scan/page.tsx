"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import LogoutButton from "@/components/LogoutButton";

export default function ScanPage() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleScan = async () => {
    if (!selectedImage) return alert("Please select or capture an image!");

    // TODO: Send to backend/AI for analysis
    console.log("📤 Sending to scanner:", selectedImage.name);
  };

  return (
    <main className="min-h-screen p-6 flex flex-col items-center justify-center space-y-6">
      <h1 className="text-3xl font-bold text-center">🍱 Scan Your Meal</h1>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
        {/* Upload from gallery or files */}
        <label className="w-full">
          <span className="block text-sm mb-1">Upload from device</span>
          <Input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
          />
        </label>

        {/* Use phone or computer camera */}
        <label className="w-full">
          <span className="block text-sm mb-1">Capture using camera</span>
          <Input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageChange}
          />
        </label>
      </div>

      {previewUrl && (
        <div className="border rounded-lg p-4 w-full max-w-sm">
          <p className="text-center text-muted-foreground mb-2">Preview</p>
          <img src={previewUrl} alt="Preview" className="w-full rounded" />
        </div>
      )}

      <Button disabled={!selectedImage} onClick={handleScan}>
        🔍 Analyze Image
      </Button>

      <LogoutButton />
    </main>
  );
}
