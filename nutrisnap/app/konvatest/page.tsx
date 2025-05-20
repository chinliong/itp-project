"use client";

import { useRef, useState, memo, useEffect } from "react";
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
          {selectedRegionIndex === regionIdx &&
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
            text={region.label || "Unlabeled"}
            fontSize={14}
            fill="white"
            {...getPolygonCenter(region.points)}
          />
        </>
      )
    );
    Region.displayName = "Region";

    const KonvaCanvasComponent = () => {
      // Flow states
      const [step, setStep] = useState<"upload" | "processing" | "segmenting" | "labeling">("upload");
      const [dishName, setDishName] = useState("");
      
      // Canvas states
      const [regions, setRegions] = useState<{
        points: { x: number; y: number }[];
        color: string;
        label: string;
      }[]>([]);
      const [currentRegion, setCurrentRegion] = useState<{
        points: { x: number; y: number }[];
        color: string;
      } | null>(null);
      const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
      const [currentLabel, setCurrentLabel] = useState("");
      const [selectedRegionIndex, setSelectedRegionIndex] = useState<number | null>(null);
      const stageRef = useRef<any>(null);
      const [canvasSize, setCanvasSize] = useState({ width: 640, height: 640 });
      const [isLoading, setIsLoading] = useState(false);

      // Helper functions
      const getPolygonCenter = (points: { x: number; y: number }[]) => {
        const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
        return { x, y };
      };

      const handleStageClick = (e: any) => {
        // Get pointer position
        const stage = e.target.getStage();
        const clickedOnEmpty = e.target === stage;
        const pos = stage.getPointerPosition();

        if (step === "segmenting") {
          // If we're segmenting and clicked on empty space, add a vertex to current region
          if (clickedOnEmpty && pos) {
            setCurrentRegion(prev => {
              if (!prev) {
                return {
                  points: [pos],
                  color: getRandomColor(),
                };
              }
              return {
                ...prev,
                points: [...prev.points, pos],
              };
            });
          }
        } else if (step === "labeling") {
          // In labeling step, just select regions
          if (clickedOnEmpty) {
            setSelectedRegionIndex(null);
          }
        }
      };

      const handleDragMove = (e: any, regionIdx: number, pointIdx: number) => {
        const pos = e.target.position();
        setRegions(prev => {
          const updated = [...prev];
          updated[regionIdx].points[pointIdx] = pos;
          return updated;
        });
      };

      const handleDeleteRegion = () => {
        if (selectedRegionIndex !== null) {
          setRegions(prev => prev.filter((_, idx) => idx !== selectedRegionIndex));
          setSelectedRegionIndex(null);
        }
      };

      const handleCompletePolygon = () => {
        if (currentRegion && currentRegion.points.length >= 3 && currentLabel) {
          // Add the completed region with label
          setRegions(prev => [
            ...prev,
            {
              points: currentRegion.points,
              color: currentRegion.color,
              label: currentLabel,
            },
          ]);
          
          // Reset for next region
          setCurrentRegion(null);
          setCurrentLabel("");
        }
      };

      const handleUploadImage = (e: any) => {
        const file = e.target.files?.[0];
        if (!file || !dishName.trim()) return;

        setStep("processing");
        setIsLoading(true);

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
            if (!blob) {
              setIsLoading(false);
              return;
            }

            const form = new FormData();
            form.append("image_file", blob, file.name);

            // POST to SAM API
            fetch("https://yugosaito4--sam-fastapi-serve.modal.run/segment", {
              method: "POST",
              body: form,
            })
              .then((res) => res.json())
              .then((data) => {
                setIsLoading(false);
                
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
                setStep("segmenting");
              })
              .catch((err) => {
                console.error("SAM segmentation error:", err);
                setIsLoading(false);
                setStep("segmenting"); // Continue anyway
              });
          }, "image/jpeg", 0.9);
        };
      };

      const renderStepContent = () => {
        switch (step) {
          case "upload":
            return (
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                <h2 className="text-xl font-bold">Step 1: Enter Dish Name & Upload Image</h2>
                <input
                  type="text"
                  placeholder="Enter dish name"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="border p-2 rounded w-full"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  disabled={!dishName.trim()}
                  className="w-full"
                />
                {!dishName.trim() && (
                  <p className="text-red-500">Please enter a dish name first</p>
                )}
              </div>
            );

          case "processing":
            return (
              <div className="flex flex-col items-center gap-4">
                <h2 className="text-xl font-bold">Processing {dishName}...</h2>
                <div className="animate-spin h-10 w-10 border-4 border-blue-500 rounded-full border-t-transparent"></div>
                <p>Segmenting image with AI. This may take a moment.</p>
              </div>
            );

          case "segmenting":
          case "labeling":
            return (
              <div className="flex flex-col items-center w-full">
                <h2 className="text-xl font-bold mb-2">Dish: {dishName}</h2>
                
                {step === "segmenting" && (
                  <div className="mb-4 flex flex-col items-center gap-2 w-full max-w-md">
                    <p className="text-sm text-gray-600">
                      Select a region to edit, or add a new region by clicking on the image.
                    </p>
                    <div className="flex gap-2 items-center w-full">
                      <input
                        type="text"
                        placeholder="Enter ingredient name"
                        value={currentLabel}
                        onChange={(e) => setCurrentLabel(e.target.value)}
                        className="border p-2 rounded flex-grow"
                      />
                      <button
                        onClick={handleCompletePolygon}
                        disabled={!currentRegion || currentRegion.points.length < 3 || !currentLabel}
                        className={`px-3 py-2 rounded ${
                          !currentRegion || currentRegion.points.length < 3 || !currentLabel
                            ? "bg-gray-300"
                            : "bg-green-600 text-white"
                        }`}
                      >
                        Complete Region
                      </button>
                    </div>
                    {currentRegion && currentRegion.points.length > 0 && (
                      <p className="text-sm">
                        {currentRegion.points.length} vertices added. 
                        {currentRegion.points.length < 3 && " Add at least 3 vertices."}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => setStep("labeling")}
                        className="px-3 py-2 rounded bg-blue-500 text-white"
                      >
                        Finish Segmenting
                      </button>
                      {selectedRegionIndex !== null && (
                        <button
                          onClick={handleDeleteRegion}
                          className="px-3 py-2 rounded bg-red-600 text-white"
                        >
                          Delete Region
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {step === "labeling" && (
                  <div className="mb-4 flex flex-col items-center gap-2 w-full max-w-md">
                    <p className="text-sm text-gray-600">
                      Select a region, then enter a label for it.
                    </p>
                    <div className="flex gap-2 items-center w-full">
                      <input
                        type="text"
                        placeholder="Enter ingredient name"
                        value={currentLabel}
                        onChange={(e) => setCurrentLabel(e.target.value)}
                        className="border p-2 rounded flex-grow"
                      />
                      <button
                        onClick={() => {
                          if (selectedRegionIndex !== null && currentLabel) {
                            setRegions(prev => {
                              const updated = [...prev];
                              updated[selectedRegionIndex].label = currentLabel;
                              return updated;
                            });
                            setCurrentLabel("");
                          }
                        }}
                        disabled={selectedRegionIndex === null || !currentLabel}
                        className={`px-3 py-2 rounded ${
                          selectedRegionIndex === null || !currentLabel
                            ? "bg-gray-300"
                            : "bg-green-600 text-white"
                        }`}
                      >
                        Label Region
                      </button>
                    </div>
                    {selectedRegionIndex !== null && (
                      <button
                        onClick={handleDeleteRegion}
                        className="px-3 py-2 rounded bg-red-600 text-white"
                      >
                        Delete Region
                      </button>
                    )}
                  </div>
                )}

                <mod.Stage
                  width={canvasSize.width}
                  height={canvasSize.height}
                  onClick={handleStageClick}
                  onTap={handleStageClick}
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
                    
                    {/* Render existing regions */}
                    {regions.map((region, regionIdx) => (
                      <Region
                        key={`region-${regionIdx}`}
                        region={region}
                        regionIdx={regionIdx}
                        selectedRegionIndex={selectedRegionIndex}
                        handleDragMove={handleDragMove}
                        setSelectedRegionIndex={setSelectedRegionIndex}
                        getPolygonCenter={getPolygonCenter}
                      />
                    ))}
                    
                    {/* Render current region being drawn */}
                    {currentRegion && currentRegion.points.length > 0 && (
                      <>
                        <mod.Line
                          points={currentRegion.points.flatMap(p => [p.x, p.y])}
                          stroke={currentRegion.color}
                          strokeWidth={2}
                          dash={[5, 5]}
                        />
                        {currentRegion.points.map((point, idx) => (
                          <mod.Circle
                            key={`current-point-${idx}`}
                            x={point.x}
                            y={point.y}
                            radius={4}
                            fill="white"
                            stroke={currentRegion.color}
                            strokeWidth={1}
                          />
                        ))}
                      </>
                    )}
                  </mod.Layer>
                </mod.Stage>

                <div className="mt-4 w-full max-w-md">
                  <h2 className="font-semibold text-lg mb-2">Ingredients in {dishName}</h2>
                  {regions.length === 0 ? (
                    <p className="text-gray-500">No ingredients labeled yet.</p>
                  ) : (
                    regions.map((region, idx) => (
                      <div
                        key={idx}
                        className={`border p-2 mb-2 rounded ${
                          selectedRegionIndex === idx ? "bg-yellow-100" : "bg-gray-100"
                        } cursor-pointer`}
                        onClick={() => setSelectedRegionIndex(idx)}
                      >
                        <strong>Ingredient #{idx + 1}</strong>
                        <p>Label: {region.label || <span className="text-red-500">Unlabeled</span>}</p>
                        <p>
                          Color: <span style={{ color: region.color }}>{region.color}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
        }
      };

      return (
        <>
          <LogoutButton />
          {renderStepContent()}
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