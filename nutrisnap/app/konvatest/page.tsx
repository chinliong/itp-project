"use client";

import { useRef, useState, memo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

const KonvaCanvas = dynamic(
  async () => {
    const mod = await import("react-konva");

    const Region = memo(
      ({
        region,
        regionIdx,
        mode,
        selectedRegionIndex,
        handleDragMove,
        setSelectedRegionIndex,
        getPolygonCenter,
      }: any) => (
        <>
          <mod.Line
            points={region.points.flatMap((p: any) => [p.x, p.y])}
            fill={region.color}
            stroke={selectedRegionIndex === regionIdx ? "yellow" : "black"}
            strokeWidth={2}
            closed
            opacity={0.6}
            onClick={(e: any) => {
              e.cancelBubble = true;
              setSelectedRegionIndex(regionIdx);
            }}
            onTouchStart={(e: any) => {
              e.cancelBubble = true;
              setSelectedRegionIndex(regionIdx);
            }}
          />
          {mode === "edit" &&
            region.points.map((point: any, pointIdx: number) => (
              <mod.Circle
                key={`handle-${regionIdx}-${pointIdx}`}
                x={point.x}
                y={point.y}
                radius={5}
                fill="white"
                stroke="black"
                strokeWidth={1}
                draggable
                onDragMove={(e: any) => handleDragMove(e, regionIdx, pointIdx)}
                onClick={(e: any) => (e.cancelBubble = true)}
                onTouchStart={(e: any) => (e.cancelBubble = true)}
              />
            ))}
          <mod.Text
            text={region.label}
            fontSize={14}
            fill="white"
            {...getPolygonCenter(region.points)}
          />
        </>
      )
    );
    Region.displayName = "Region";


    const KonvaCanvasComponent = () => {
      const [regions, setRegions] = useState<{
        points: { x: number; y: number }[];
        color: string;
        label: string;
      }[]>([]);
      const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
      const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
      const [currentLabel, setCurrentLabel] = useState("");
      const [mode, setMode] = useState<"draw" | "edit">("draw");
      const [selectedRegionIndex, setSelectedRegionIndex] = useState<number | null>(null);
      const stageRef = useRef<any>(null);
      const [canvasSize, setCanvasSize] = useState({ width: 640, height: 640 });

      const handleStageClick = (e: any) => {
        const clickedOnEmpty = e.target === e.target.getStage();
        if (clickedOnEmpty) {
          setSelectedRegionIndex(null);
        }
      };

      const handleDrawPoint = (e: any) => {
        if (mode === "draw" && currentLabel) {
          const pos = e.target.getStage().getPointerPosition();
          if (pos) {
            setCurrentPoints((prev) => [...prev, pos]);
          }
        }
      };

      const completePolygon = () => {
        if (currentPoints.length >= 3 && currentLabel) {
          const newRegion = {
            points: currentPoints,
            color: getRandomColor(),
            label: currentLabel,
          };
          setRegions((prev) => [...prev, newRegion]);
          setCurrentPoints([]);
          setCurrentLabel("");
          setMode("edit");
          setSelectedRegionIndex(null);
        } else {
          setSelectedRegionIndex(null);
          setMode("draw");
        }
      };

      const handleDragMove = (e: any, regionIdx: number, pointIdx: number) => {
        const pos = e.target.position();
        setRegions((prev) => {
          const updated = [...prev];
          updated[regionIdx].points[pointIdx] = pos;
          return updated;
        });
      };

      const getPolygonCenter = (points: { x: number; y: number }[]) => {
        const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
        return { x, y };
      };

      const handleDeleteRegion = () => {
        if (selectedRegionIndex !== null) {
          setRegions((prev) => prev.filter((_, idx) => idx !== selectedRegionIndex));
          setSelectedRegionIndex(null);
        }
      };

      return (
        <>
          <LogoutButton />
          <div className="mb-4 flex flex-col items-center gap-2">
           <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const img = new window.Image();
                const url = URL.createObjectURL(file);
                img.src = url;

                img.onload = () => {
                  const MAX_DIM = 640;
                  const scale = MAX_DIM / Math.max(img.width, img.height);
                  const cw = Math.round(img.width * scale);
                  const ch = Math.round(img.height * scale);
                  setCanvasSize({ width: cw, height: ch }); 

                  const canvas = document.createElement("canvas");
                  canvas.width = cw;
                  canvas.height = ch;
                  const ctx = canvas.getContext("2d")!;
                  ctx.drawImage(img, 0, 0, cw, ch);

                  const previewImg = new window.Image();
                  previewImg.src = canvas.toDataURL("image/jpeg", 0.9);
                  previewImg.onload = () => setImageObj(previewImg); 

                  canvas.toBlob((blob) => {
                    if (!blob) return;

                    const form = new FormData();
                    form.append("image_file", blob, file.name);
                    
                    // POST SAM
                    fetch("https://yugosaito4--sam-fastapi-serve.modal.run/segment", {
                      method: "POST",
                      body: form,
                    })
                      .then((res) => res.json())
                      .then((data) => {
                        if (!Array.isArray(data.polygons)) {
                          console.error("Unexpected SAM response:", data);
                          return;
                        }

                        const autoRegions = data.polygons.map((poly: any) => ({
                          points: poly.polygon,
                          label: "",
                          color: getRandomColor(),
                        }));

                        setRegions(autoRegions);
                        setMode("edit");
                        setSelectedRegionIndex(null);
                      })
                      .catch((err) => console.error("SAM segmentation error:", err));
                  }, "image/jpeg", 0.9);
                };
              }}
            />
            <input
              type="text"
              placeholder="Enter region name"
              value={currentLabel}
              onChange={(e) => setCurrentLabel(e.target.value)}
              className="border p-1 rounded w-64"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setMode("draw");
                  setSelectedRegionIndex(null);
                }}
                className={`px-3 py-1 border rounded ${mode === "draw" ? "bg-blue-500 text-white" : "bg-white"}`}
              >
                Draw
              </button>
              <button
                onClick={() => setMode("edit")}
                className={`px-3 py-1 border rounded ${mode === "edit" ? "bg-purple-500 text-white" : "bg-white"}`}
              >
                Edit
              </button>
              <button
                onClick={completePolygon}
                className="px-3 py-1 border rounded bg-green-600 text-white"
              >
                Complete Polygon
              </button>
              {selectedRegionIndex !== null && (
                <button
                  onClick={handleDeleteRegion}
                  className="px-3 py-1 border rounded bg-red-600 text-white"
                >
                  Delete Region
                </button>
              )}
            </div>
          </div>

          <mod.Stage
            width={canvasSize.width}
            height={canvasSize.height}
            onMouseDown={(e) => {
              handleStageClick(e);
              handleDrawPoint(e);
            }}
            onTouchStart={(e) => {
              handleStageClick(e);
              handleDrawPoint(e);
            }}
            style={{
              border: "1px solid #ccc",
              background: "white",
              touchAction: "none",
            }}
            ref={stageRef}
          >
            <mod.Layer>
              {imageObj && (
                <mod.Image
                  image={imageObj}
                  width={canvasSize.width}
                  height={canvasSize.height}
                />
              )}
              {regions.map((region, regionIdx) => (
                <Region
                  key={`region-${regionIdx}`}
                  region={region}
                  regionIdx={regionIdx}
                  mode={mode}
                  selectedRegionIndex={selectedRegionIndex}
                  handleDragMove={handleDragMove}
                  setSelectedRegionIndex={setSelectedRegionIndex}
                  getPolygonCenter={getPolygonCenter}
                />
              ))}
              {currentPoints.length > 1 && (
                <mod.Line
                  points={currentPoints.flatMap((p) => [p.x, p.y])}
                  stroke="#555"
                  strokeWidth={2}
                />
              )}
            </mod.Layer>
          </mod.Stage>

          <div className="mt-4 w-full max-w-md">
            <h2 className="font-semibold text-lg mb-2">Labeled Regions</h2>
            {regions.map((region, idx) => (
              <div key={idx} className="border p-2 mb-2 rounded bg-gray-100">
                <strong>Region #{idx + 1}</strong>
                <p>Label: {region.label}</p>
                <p>
                  Color: <span style={{ color: region.color }}>{region.color}</span>
                </p>
              </div>
            ))}
          </div>
        </>
      );
    };

    KonvaCanvasComponent.displayName = "KonvaCanvasComponent";
    return KonvaCanvasComponent;
  },
  { ssr: false }
);

const getRandomColor = () => {
  const colors = ["red", "green", "blue", "orange", "purple"];
  return colors[Math.floor(Math.random() * colors.length)];
};

export default function DrawingPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="mb-4 w-full max-w-2xl flex justify-start">
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded"
        >
          ← Back
        </button>
      </div>
      <KonvaCanvas />
    </main>
  );
}
