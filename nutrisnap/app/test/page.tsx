'use client';

import { useState } from 'react';

export default function Sam2UploadPage() {
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [zipUrl, setZipUrl] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      setZipUrl(null);
    }
  };

  const handleSubmit = async () => {
    if (!image) return;
    setLoading(true);
    setZipUrl(null);

    try {
      const base64 = await toBase64(image);

      // 1. Upload image and get assetId
      const uploadRes = await fetch('/api/image-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64.split(',')[1] })
      });
      const { assetId } = await uploadRes.json();

      // 2. Detect food items from image
      const detectRes = await fetch('/api/mistral-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64.split(',')[1] })
      });
      const { items } = await detectRes.json();
      console.log("Detected food items:", items);

      // 3. Call SAM2 (returns zip)
      const samRes = await fetch('/api/sam2-segment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId, items })
      });

      if (samRes.ok) {
        const blob = await samRes.blob();
        const url = URL.createObjectURL(blob);
        setZipUrl(url);
      } else {
        const error = await samRes.json();
        alert(`SAM2 error: ${error.details?.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const toBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  return (
    <div className="max-w-xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-bold mb-4">Upload Image → Mistral → SAM2</h1>

      <input type="file" accept="image/*" onChange={handleFileChange} className="mb-4" />
      <button
        onClick={handleSubmit}
        disabled={!image || loading}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {loading ? 'Processing…' : 'Run SAM2'}
      </button>

      {zipUrl && (
        <div className="mt-6">
          <a
            href={zipUrl}
            download="sam2_output.zip"
            className="text-blue-500 underline"
          >
            Download ZIP Result
          </a>
        </div>
      )}
    </div>
  );
}
