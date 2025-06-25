'use client';

import { useState, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import Konva from 'konva';
import simplify from 'simplify-js';
import { Stage, Layer, Image as KonvaImage, Line, Transformer, Text } from 'react-konva';
import { isoContours } from 'marching-squares';

export default function Sam2UploadPage() {
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [canvasImage, setCanvasImage] = useState<HTMLImageElement | null>(null);
  const [polygons, setPolygons] = useState<{ id: string; label: string; points: number[] }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      setCanvasImage(null);
      setPolygons([]);
    }
  };

  const handleSubmit = async () => {
    if (!image) return;
    setLoading(true);

    try {
      const base64 = await toBase64(image);

      const uploadRes = await fetch('/api/image-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64.split(',')[1] })
      });
      const { assetId } = await uploadRes.json();

      const detectRes = await fetch('/api/mistral-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64.split(',')[1] })
      });
      const { items } = await detectRes.json();

      const samRes = await fetch('/api/sam2-segment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId, items })
      });

      if (!samRes.ok) throw new Error('SAM2 call failed');

      const blob = await samRes.blob();
      const zip = await JSZip.loadAsync(blob);
      const responseText = await zip.file(/\.response$/i)[0].async('string');
      const outImgBlob = await zip.file(/\.jpg$/i)[0].async('blob');
      const responseJson = JSON.parse(responseText);

      const width = responseJson.choices[0].message.content.frame_width;
      const height = responseJson.choices[0].message.content.frame_height;
      const flatMask = responseJson.choices[0].message.content.mask;
      const objects = responseJson.choices[0].message.content.objects;

      const imageUrl = URL.createObjectURL(outImgBlob);
      const htmlImg = new window.Image();
      htmlImg.src = imageUrl;
      await new Promise(resolve => htmlImg.onload = resolve);
      setCanvasImage(htmlImg);

      const mask2D: number[][] = [];
      for (let y = 0; y < height; y++) {
        mask2D.push(flatMask.slice(y * width, (y + 1) * width));
      }

      const newPolygons: { id: string; label: string; points: number[] }[] = [];

      objects.forEach((obj: any, objIndex: number) => {
        const label = obj.label;
        const objectId = obj.object_id;

        const binaryMask: number[][] = mask2D.map(row => row.map(val => (val === objectId ? 0 : 1)));
        const contours = isoContours(binaryMask, [0.5]);

        contours.forEach((contour, contourIdx) => {
          if (!Array.isArray(contour) || contour.length === 0) return;

          const outerRing = contour[0]; // Only use outermost ring
          const pointObjects = outerRing
            .filter(coord => Array.isArray(coord) && coord.length >= 2)
            .map(coord => ({ x: Number(coord[0]), y: Number(coord[1]) }))
            .filter(p => !isNaN(p.x) && !isNaN(p.y));

          const simplified = simplify(pointObjects, 8.0, true);
          const simplifiedPoints: number[] = simplified.flatMap(p => [p.x, p.y]);

          if (simplifiedPoints.length > 0) {
            const id = `${objIndex}_${contourIdx}`;
            newPolygons.push({ id, label, points: simplifiedPoints });
          }
        });
      });

      setPolygons(newPolygons);
    } catch (err) {
      console.error(err);
      alert('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleStageClick = (e: any) => {
    if (e.target === e.target.getStage()) {
      setSelectedId(null);
      return;
    }
    if (e.target.hasName('polygon')) {
      setSelectedId(e.target.id());
    }
  };

  const handlePolygonChange = (id: string, newPoints: number[]) => {
    setPolygons(prev => prev.map(poly => poly.id === id ? { ...poly, points: newPoints } : poly));
  };

  useEffect(() => {
    if (selectedId && transformerRef.current) {
      const stage = stageRef.current;
      if (stage) {
        const selectedNode = stage.findOne(`#${selectedId}`);
        if (selectedNode) {
          transformerRef.current.nodes([selectedNode]);
          transformerRef.current.getLayer()?.batchDraw();
        }
      }
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selectedId]);

  const EditablePolygon = ({ polygon }: { polygon: { id: string; label: string; points: number[] } }) => {
    return (
      <>
        <Line
          id={polygon.id}
          name="polygon"
          points={polygon.points}
          closed
          stroke={selectedId === polygon.id ? 'blue' : 'red'}
          strokeWidth={selectedId === polygon.id ? 3 : 1}
          fill="rgba(255,0,0,0.3)"
          draggable
          onDragEnd={(e) => {
            const node = e.target;
            const newPoints = polygon.points.map((point, index) =>
              index % 2 === 0 ? point + node.x() : point + node.y()
            );
            handlePolygonChange(polygon.id, newPoints);
            node.position({ x: 0, y: 0 });
          }}
          onClick={() => setSelectedId(polygon.id)}
        />
        <Text
          text={polygon.label}
          x={polygon.points[0]}
          y={polygon.points[1]}
          fontSize={12}
          fill="black"
          stroke="white"
          strokeWidth={0.5}
        />
      </>
    );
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
      <h1 className="text-2xl font-bold mb-4">Upload Image → Mistral → SAM2 → Polygon</h1>

      <input type="file" accept="image/*" onChange={handleFileChange} className="mb-4" />
      <button
        onClick={handleSubmit}
        disabled={!image || loading}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {loading ? 'Processing…' : 'Run SAM2'}
      </button>

      {canvasImage && (
        <Stage
          width={canvasImage.width}
          height={canvasImage.height}
          ref={stageRef}
          className="mt-6"
          onMouseDown={handleStageClick}
          onTouchStart={handleStageClick}
        >
          <Layer>
            <KonvaImage image={canvasImage} />
            {polygons.map((poly) => (
              <EditablePolygon key={poly.id} polygon={poly} />
            ))}
            <Transformer ref={transformerRef} />
          </Layer>
        </Stage>
      )}

      {polygons.length > 0 && (
        <div className="mt-4">
          <h3 className="text-lg font-semibold mb-2">Detected Objects:</h3>
          <ul className="list-disc pl-5">
            {polygons.map((poly) => (
              <li key={poly.id} className="text-sm">
                {poly.label} ({poly.points.length / 2} points)
                {selectedId === poly.id && <span className="ml-2 text-blue-600 font-semibold">← Selected</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
