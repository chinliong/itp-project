'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Circle, Text } from 'react-konva';
import Konva from 'konva';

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
  const [konvaImg, setKonvaImg] = useState<CanvasImageSource | undefined>(undefined);
  const [processTime, setProcessTime] = useState<number | null>(null);

  const FIXED_WIDTH = 512;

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

  useEffect(() => {
    if (!imageURL) return;
    const img = new window.Image();
    img.src = imageURL;
    img.onload = () => setKonvaImg(img);
  }, [imageURL]);

  const simplifyPolygon = (pts: { x: number; y: number }[], epsilonFactor = 0.01) => {
    const flat = pts.flatMap(p => [p.x, p.y]);
    const contour = new Konva.Line({ points: flat });
    const simplified = contour.getSelfRect();
    return pts; // Simplification placeholder
  };

  const handleUpload = async () => {
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      setLoading(true);
      setProcessTime(null);
      const startTime = performance.now();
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

        const endTime = performance.now();
        setProcessTime((endTime - startTime) / 1000);
      } catch (err) {
        console.error('Upload failed', err);
        setPolygons([]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (polyIdx: number, ptIdx: number, pos: { x: number; y: number }) => {
    setPolygons(prev => {
      const updated = [...prev];
      updated[polyIdx].polygon[ptIdx] = pos;
      return updated;
    });
  };

  const handleDelete = (polyIdx: number) => {
    setPolygons(prev => prev.filter((_, i) => i !== polyIdx));
  };

  const getScaledSize = () => {
    const scale = FIXED_WIDTH / originalSize.width;
    return {
      width: FIXED_WIDTH,
      height: originalSize.height * scale,
      scaleX: scale,
      scaleY: scale
    };
  };

  const { width, height, scaleX, scaleY } = getScaledSize();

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

      {konvaImg && (
        <Stage width={width} height={height} className="mt-6 border">
          <Layer>
            <KonvaImage image={konvaImg} width={width} height={height} />
            {polygons.map((poly, pIdx) => (
              <React.Fragment key={pIdx}>
                <Line
                  points={poly.polygon.flatMap(p => [p.x * scaleX, p.y * scaleY])}
                  closed
                  stroke="red"
                  fill="rgba(255,0,0,0.3)"
                  strokeWidth={2}
                  onClick={() => handleDelete(pIdx)}
                />
                <Text
                  text={poly.label}
                  x={poly.polygon[0].x * scaleX + 6}
                  y={poly.polygon[0].y * scaleY - 18}
                  fontSize={14}
                  fill="black"
                  stroke="black"
                  strokeWidth={0.8}
                />
                {poly.polygon.map((pt, i) => (
                  <Circle
                    key={i}
                    x={pt.x * scaleX}
                    y={pt.y * scaleY}
                    radius={5}
                    fill="blue"
                    draggable
                    onDragMove={(e) => handleDrag(pIdx, i, {
                      x: e.target.x() / scaleX,
                      y: e.target.y() / scaleY,
                    })}
                  />
                ))}
              </React.Fragment>
            ))}
          </Layer>
        </Stage>
      )}
    </div>
  );
}
