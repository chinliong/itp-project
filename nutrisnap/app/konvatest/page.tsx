"use client";

import { useRef, useState, memo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { Button } from "@/components/ui/Button";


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
        isEditingVertices,
        handleEdgeClick,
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
              
              // If in vertex editing mode, clicking on the edge adds a vertex
              if (isEditingVertices && selectedRegionIndex === regionIdx) {
                handleEdgeClick(e, regionIdx);
                }
              }}
              onTap={(e: any) => {
              e.cancelBubble = true;
              setSelectedRegionIndex(regionIdx);

              if (isEditingVertices && selectedRegionIndex === regionIdx) {
                handleEdgeClick(e, regionIdx); 
                }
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
      const [step, setStep] = useState<
        "upload" | "processing" | "segmenting" | "labeling"
      >("upload");
      const [dishName, setDishName] = useState("");
      const [dishNameConfirmed, setDishNameConfirmed] = useState(false);


      // Canvas states
      const [regions, setRegions] = useState<
        {
          points: { x: number; y: number }[];
          color: string;
          label: string;
        }[]
      >([]);
      const [currentRegion, setCurrentRegion] = useState<{
        points: { x: number; y: number }[];
        color: string;
        isComplete?: boolean;
      } | null>(null);
      const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
      const [currentLabel, setCurrentLabel] = useState("");
      const [selectedRegionIndex, setSelectedRegionIndex] = useState<
        number | null
      >(null);
      const stageRef = useRef<any>(null);
      const [canvasSize, setCanvasSize] = useState({ width: 640, height: 640 });
      const [isLoading, setIsLoading] = useState(false);
      const [isDrawingMode, setIsDrawingMode] = useState(false);
      const [isEditingVertices, setIsEditingVertices] = useState(false);

      // Helper functions
      const getPolygonCenter = (points: { x: number; y: number }[]) => {
        const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
        return { x, y };
      };

      const startNewPolygon = () => {
        setCurrentRegion(null);
        setCurrentLabel("");
        setIsDrawingMode(true);
        setIsEditingVertices(false);
        setSelectedRegionIndex(null);
      };

      const cancelDrawing = () => {
        setCurrentRegion(null);
        setIsDrawingMode(false);
      };

      const startEditingVertices = () => {
        if (selectedRegionIndex !== null) {
          setIsEditingVertices(true);
          setIsDrawingMode(false);
        }
      };

      const stopEditingVertices = () => {
        setIsEditingVertices(false);
      };

      // Function to handle clicking on a polygon edge to add vertex
      const handleEdgeClick = (e: any, regionIdx: number) => {
        // Get pointer position
        const stage = e.target.getStage();
        const pos = stage.getPointerPosition();
        
        if (!pos) return;
        
        // Find the best position to insert the new vertex
        const region = regions[regionIdx];
        const points = region.points;
        
        // Find the closest segment to insert the new point
        let minDistance = Infinity;
        let insertIndex = -1;
        
        for (let i = 0; i < points.length; i++) {
          const nextIdx = (i + 1) % points.length;
          const p1 = points[i];
          const p2 = points[nextIdx];
          
          // Calculate distance from click to line segment
          const distance = distToSegment(pos, p1, p2);
          
          if (distance < minDistance) {
            minDistance = distance;
            insertIndex = nextIdx; // Insert after the first point of the segment
          }
        }
        
        if (insertIndex !== -1) {
          setRegions(prev => {
            const updated = [...prev];
            // Insert the new point at the determined position
            const newPoints = [...updated[regionIdx].points];
            newPoints.splice(insertIndex, 0, pos);
            updated[regionIdx] = {
              ...updated[regionIdx],
              points: newPoints
            };
            return updated;
          });
        }
      };

      

      // Helper function to calculate distance from point to line segment
      const distToSegment = (p: {x: number, y: number}, v: {x: number, y: number}, w: {x: number, y: number}) => {
        const l2 = dist2(v, w);
        if (l2 === 0) return dist2(p, v);
        
        // Consider the line extending the segment, parameterized as v + t (w - v)
        // We find projection of point p onto the line. 
        // It falls where t = [(p-v) . (w-v)] / |w-v|^2
        // We clamp t from [0,1] to handle points outside the segment vw.
        const t = Math.max(0, Math.min(1, 
          (((p.x - v.x) * (w.x - v.x)) + ((p.y - v.y) * (w.y - v.y))) / l2
        ));
        
        const projection = {
          x: v.x + t * (w.x - v.x),
          y: v.y + t * (w.y - v.y)
        };
        
        return dist2(p, projection);
      };

      // Helper to calculate squared distance between two points
      const dist2 = (v: {x: number, y: number}, w: {x: number, y: number}) => {
        return Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
      };

      // FIXED: Improved stage click handler for better drawing experience
      const handleStageClick = (e: any) => {
        // Get pointer position
        const stage = e.target.getStage();
        const pos = stage.getPointerPosition();

        if (!pos) return;

        if (step === "segmenting") {
          // When in drawing mode, always add points
          if (isDrawingMode) {
            e.cancelBubble = true; // Prevent event bubbling

            setCurrentRegion((prev) => {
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
          } else {
            // Not in drawing mode - handle selection
            const clickedOnEmpty = e.target === stage;
            if (clickedOnEmpty) {
              setSelectedRegionIndex(null);
              setIsEditingVertices(false);
            }
          }
        } else if (step === "labeling") {
          // In labeling step
          const clickedOnEmpty = e.target === stage;
          if (clickedOnEmpty) {
            setSelectedRegionIndex(null);
            setIsEditingVertices(false);
          }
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

      const handleDeleteRegion = () => {
        if (selectedRegionIndex !== null) {
          setRegions(prev => {
            const updated = prev.filter((_, idx) => idx !== selectedRegionIndex);
            return [...updated]; // make sure a new array is returned
          });
          setSelectedRegionIndex(null);
          setCurrentLabel(""); // clear label input
          setIsEditingVertices(false);
        }
      };


      const handleCompletePolygon = () => {
        if (currentRegion && currentRegion.points.length >= 3 && currentLabel) {
          // Add the completed region with label
          setRegions((prev) => [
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
          setIsDrawingMode(false);
        }
      };

      const handleUploadImage = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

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

          canvas.toBlob(
            (blob) => {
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
            },
            "image/jpeg",
            0.9
          );
        };
      };

      const renderStepContent = () => {
        switch (step) {
          case "upload":
            return (
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                <h2 className="text-xl font-bold">
                  Step 1: Upload Image & Enter Dish Name
                </h2>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  className="w-full"
                />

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
              <div className="mb-4 w-full max-w-md">
                  {!dishNameConfirmed ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter dish name"
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        className="border p-2 rounded flex-grow"
                      />
                      <Button
                        onClick={() => {
                          if (dishName.trim()) setDishNameConfirmed(true);
                        }}
                        className="text-white px-3 py-2 rounded"
                        disabled={!dishName.trim()}
                      >
                        Confirm
                      </Button>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <h2 className="text-xl font-bold">Dish: {dishName}</h2>
                      <Button
                        onClick={() => setDishNameConfirmed(false)}
                        className="text-sm text-white"
                      >
                        Edit
                      </Button>
                    </div>
                  )}
                </div>


                {step === "segmenting" && (
                  <div className="mb-4 flex flex-col items-center gap-2 w-full max-w-md">
                    {isDrawingMode ? (
                      <>
                        <div className="p-2 rounded w-full text-center mb-2">
                          <p className="font-medium">
                            Drawing Mode: Click on the image to add points
                          </p>
                          {currentRegion && (
                            <p className="text-sm mt-1">
                              {currentRegion.points.length} vertices added
                              {currentRegion.points.length < 3
                                ? " (add at least 3 vertices)"
                                : " - ready to complete!"}
                            </p>
                          )}
                        </div>

                        {/* Drawing controls */}
                        <div className="flex flex-col gap-2 w-full">
                          {/* First show Done Button for completing the polygon drawing */}
                          {currentRegion &&
                            currentRegion.points.length >= 3 && (
                              <Button
                                onClick={() => {
                                  if (
                                    currentRegion &&
                                    currentRegion.points.length >= 3
                                  ) {
                                    // Request label after polygon is drawn
                                    setCurrentRegion({
                                      ...currentRegion,
                                      isComplete: true,
                                    });
                                  }
                                }}
                                className="px-3 py-2 rounded text-white font-bold"
                              >
                                Done Drawing ✓
                              </Button>
                            )}

                          {/* Show labeling input after polygon is marked as complete */}
                          {currentRegion?.isComplete && (
                            <div className="mt-2 border-t pt-2 w-full">
                              <p className="text-sm font-medium mb-1">
                                Name this ingredient:
                              </p>
                              <div className="flex gap-2 items-center w-full">
                                <input
                                  type="text"
                                  placeholder="Enter ingredient name"
                                  value={currentLabel}
                                  onChange={(e) =>
                                    setCurrentLabel(e.target.value)
                                  }
                                  className="border p-2 rounded flex-grow"
                                  autoFocus
                                />
                                <Button
                                  onClick={handleCompletePolygon}
                                  disabled={!currentLabel}
                                  className={`px-3 py-2 rounded ${
                                    !currentLabel
                                      ? "bg-gray-300"
                                      : "bg-green-600 text-white"
                                  }`}
                                >
                                  Save Region
                                </Button>
                              </div>
                            </div>
                          )}

                          <div className="flex gap-2 w-full mt-2">
                            <Button
                              onClick={cancelDrawing}
                              className="px-3 py-2 rounded text-white"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : isEditingVertices ? (
                      <>
                        <div className="p-2 rounded w-full text-center mb-2">
                          <p className="font-medium">
                            Vertex Editing Mode: Click on polygon edges to add vertices
                          </p>
                          <p className="text-sm mt-1">
                            Region #{selectedRegionIndex! + 1}: {regions[selectedRegionIndex!].label || "Unlabeled"}
                          </p>
                        </div>
                        <div className="flex gap-2 w-full">
                          <Button
                            onClick={stopEditingVertices}
                            className="px-3 py-2 rounded  text-white"
                          >
                            Done Editing
                          </Button>
                          <Button
                            onClick={handleDeleteRegion}
                            className="px-3 py-2 rounded text-white"
                          >
                            Delete Region
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-gray-600">
                          Select a region to edit, or add a new polygon.
                        </p>
                        <div className="flex flex-wrap gap-2 w-full">
                          <Button
                            onClick={startNewPolygon}
                            className="px-3 py-2 rounded text-white"
                          >
                            Add New Polygon
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={startEditingVertices}
                              className="px-3 py-2 rounded text-white"
                            >
                              Add Vertices
                            </Button>
                          )}
                          <Button
                            onClick={() => setStep("labeling")}
                            className="px-3 py-2 rounded text-white"
                          >
                            Finish Segmenting
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={handleDeleteRegion}
                              className="px-3 py-2 rounded text-white"
                            >
                              Delete Region
                            </Button>
                          )}
                        </div>
                      </>
                    )}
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
                      <Button
                        onClick={() => {
                          if (selectedRegionIndex !== null && currentLabel) {
                            setRegions((prev) => {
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
                      </Button>
                    </div>
                    <Button
                      onClick={() => setStep("segmenting")}
                      className="px-3 py-2 rounded text-white"
                    >
                      Edit Segmentations
                    </Button>
                    {selectedRegionIndex !== null && (
                      <Button
                        onClick={handleDeleteRegion}
                        className="px-3 py-2 rounded text-white"
                      >
                        Delete Region
                      </Button>
                    )}
                  </div>
                )}

                {/* FIXED: Improved Stage structure for better drawing interactions */}
                <mod.Stage
                  width={canvasSize.width}
                  height={canvasSize.height}
                  onClick={handleStageClick}
                  style={{
                    border: "1px solid #ccc",
                    background: "white",
                    touchAction: isDrawingMode || isEditingVertices ? "none" : "auto",
                    cursor: isDrawingMode ? "crosshair" : 
                           isEditingVertices ? "cell" : "default",
                  }}
                  ref={stageRef}
                >
                  {/* Background image layer - always non-interactive */}
                  <mod.Layer>
                    {imageObj && (
                      <mod.Image
                        image={imageObj}
                        width={canvasSize.width}
                        height={canvasSize.height}
                        listening={false}
                      />
                    )}
                  </mod.Layer>

                  {/* Regions layer - only interactive when not drawing */}
                  <mod.Layer listening={!isDrawingMode}>
                    {regions.map((region, regionIdx) => (
                      <Region
                        key={`region-${regionIdx}`}
                        region={region}
                        regionIdx={regionIdx}
                        selectedRegionIndex={selectedRegionIndex}
                        handleDragMove={handleDragMove}
                        setSelectedRegionIndex={setSelectedRegionIndex}
                        getPolygonCenter={getPolygonCenter}
                        isEditingVertices={isEditingVertices}
                        handleEdgeClick={handleEdgeClick}
                      />
                    ))}
                  </mod.Layer>

                  {/* Drawing layer - transparent overlay to capture clicks */}
                  <mod.Layer>
                    {isDrawingMode && (
                      <mod.Rect
                        width={canvasSize.width}
                        height={canvasSize.height}
                        fill="transparent"
                      />
                    )}

                    {/* Current region being drawn */}
                    {currentRegion && currentRegion.points.length > 0 && (
                      <>
                        <mod.Line
                          points={currentRegion.points.flatMap((p) => [
                            p.x,
                            p.y,
                          ])}
                          stroke={currentRegion.color}
                          strokeWidth={2}
                          dash={[5, 5]}
                          listening={false}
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
                            listening={false}
                          />
                        ))}
                      </>
                    )}
                  </mod.Layer>
                </mod.Stage>

                <div className="mt-4 w-full max-w-md">
                  <h2 className="font-semibold text-lg mb-2">
                    Ingredients in {dishName}
                  </h2>
                  {regions.length === 0 ? (
                    <p className="text-gray-500">No ingredients labeled yet.</p>
                  ) : (
                    regions.map((region, idx) => (
                      <div
                        key={idx}
                        className={`border p-2 mb-2 rounded ${
                          selectedRegionIndex === idx
                            ? "bg-yellow-100"
                            : "bg-gray-100"
                        } cursor-pointer`}
                        onClick={() => setSelectedRegionIndex(idx)}
                      >
                        <strong>Ingredient #{idx + 1}</strong>
                        <p>
                          Label:{" "}
                          {region.label || (
                            <span className="text-red-500">Unlabeled</span>
                          )}
                        </p>
                        <p>
                          Color:{" "}
                          <span style={{ color: region.color }}>
                            {region.color}
                          </span>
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
        <LogoutButton />
      </div>
      <KonvaCanvas />
    </main>
  );
}