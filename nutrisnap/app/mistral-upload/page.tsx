'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';

interface Polygon {
  label: string;
  polygon: { x: number; y: number }[];
}

export default function MistralUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [imageURL, setImageURL] = useState<string>('');
  const [originalSize, setOriginalSize] = useState<{ width: number; height: number }>({ width: 1, height: 1 });
  const [loading, setLoading] = useState(false);
  const [polygons, setPolygons] = useState<Polygon[]>([]);
  const imageRef = useRef<HTMLImageElement>(null);
  const [processTime, setProcessTime] = useState<number | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const newFile = e.target.files[0];
      setFile(newFile);
      const url = URL.createObjectURL(newFile);
      setImageURL(url);
      setPolygons([]);

      const img = new window.Image();
      img.src = url;
      img.onload = () => {
        setOriginalSize({ width: img.width, height: img.height });
      };
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      setLoading(true);
      setProcessTime(null); // Reset timer
      const startTime = performance.now(); // ⏱️ Start timing
      try {
        const mistralRes = await fetch('/api/mistral-detect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64String })
        });
        const { items } = await mistralRes.json();

        const florenceRes = await fetch('/api/florence-segment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64String, items })
        });
        const { polygons } = await florenceRes.json();
        setPolygons(polygons || []);

        const endTime = performance.now(); // ⏱️ Stop timing
        setProcessTime(((endTime - startTime) / 1000)); // seconds
      } catch (err) {
        console.error('Upload failed', err);
        setPolygons([]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const getScale = () => {
    if (!imageRef.current) return { scaleX: 1, scaleY: 1 };
    const displayedWidth = imageRef.current.clientWidth;
    const displayedHeight = imageRef.current.clientHeight;
    return {
      scaleX: displayedWidth / originalSize.width,
      scaleY: displayedHeight / originalSize.height,
    };
  };

  const { scaleX, scaleY } = getScale();

  const handlePolygonClick = (index: number) => {
  setPolygons(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-xl font-bold mb-4">Upload Image for Food Segmentation</h1>
      <input type="file" accept="image/*" onChange={handleFileChange} />
      <button
        onClick={handleUpload}
        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
        disabled={!file || loading}
      >
        {loading ? 'Processing...' : 'Detect & Segment'}
      </button>

      {processTime !== null && (
        <p className="mt-2 text-sm text-gray-600">
          Processing took {processTime.toFixed(2)} seconds.
        </p>
      )}

      {imageURL && (
        <div className="relative mt-6 border">
          <img
            ref={imageRef}
            src={imageURL}
            alt="Preview"
            className="w-full h-auto"
          />
          <svg
            className="absolute top-0 left-0 w-full h-full"
            style={{ pointerEvents: 'auto' }}
          >
            {polygons.map((poly, idx) => (
              <polygon
                key={idx}
                points={poly.polygon.map(p => `${p.x * scaleX},${p.y * scaleY}`).join(' ')}
                fill="rgba(255,0,0,0.3)"
                stroke="red"
                strokeWidth={2}
                onClick={() => handlePolygonClick(idx)}
                style={{ cursor: 'pointer' }}
              />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
