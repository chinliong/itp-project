"use client";

import { useRef, useState, memo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { Button } from "@/components/ui/button";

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
          setRegions((prev) => {
            const updated = [...prev];
            // Insert the new point at the determined position
            const newPoints = [...updated[regionIdx].points];
            newPoints.splice(insertIndex, 0, pos);
            updated[regionIdx] = {
              ...updated[regionIdx],
              points: newPoints,
            };
            return updated;
          });
        }
      };

      // Helper function to calculate distance from point to line segment
      const distToSegment = (
        p: { x: number; y: number },
        v: { x: number; y: number },
        w: { x: number; y: number }
      ) => {
        const l2 = dist2(v, w);
        if (l2 === 0) return dist2(p, v);

        // Consider the line extending the segment, parameterized as v + t (w - v)
        // We find projection of point p onto the line.
        // It falls where t = [(p-v) . (w-v)] / |w-v|^2
        // We clamp t from [0,1] to handle points outside the segment vw.
        const t = Math.max(
          0,
          Math.min(
            1,
            ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2
          )
        );

        const projection = {
          x: v.x + t * (w.x - v.x),
          y: v.y + t * (w.y - v.y),
        };

        return dist2(p, projection);
      };

      // Helper to calculate squared distance between two points
      const dist2 = (
        v: { x: number; y: number },
        w: { x: number; y: number }
      ) => {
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
                  color: getDistinctColor(),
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
          // Get the color before deleting the region
          const colorToRemove = regions[selectedRegionIndex].color;
          
          setRegions((prev) => {
            const updated = prev.filter(
              (_, idx) => idx !== selectedRegionIndex
            );
            return [...updated]; // make sure a new array is returned
          });
          
          // Remove this color from the usedColors set so it can be reused
          usedColors.delete(colorToRemove);
          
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
          const screenWidth = window.innerWidth;
          const safeMargin = 32; // e.g., 16px padding on each side
          const maxAllowedWidth = Math.min(640, screenWidth - safeMargin);

          const scale = maxAllowedWidth / Math.max(img.width, img.height);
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
                    color: getDistinctColor(),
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
              <div className="flex flex-col items-center justify-center min-h-[70vh] w-full">
                <div className="flex flex-col items-center gap-6 w-full max-w-lg p-10 bg-white rounded-xl shadow-lg mx-auto">
                  <h2 className="text-3xl font-bold text-gray-800 text-center">
                    Upload Your Dish Image
                  </h2>
                  <p className="text-gray-600 text-center max-w-md">
                    Take a picture of your food and let our AI help identify ingredients for nutritional analysis.
                  </p>
                  <div className="w-full border-2 border-dashed border-blue-300 rounded-xl p-10 text-center hover:border-blue-500 transition-colors bg-blue-50 hover:bg-blue-100">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                      id="file-upload"
                    />
                    <label
                      htmlFor="file-upload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-4 border-2 border-blue-200">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-10 w-10 text-blue-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0l-4 4m4-4v12"
                          />
                        </svg>
                      </div>
                      <span className="text-md font-medium text-blue-700">
                        Click to select an image
                      </span>
                      <span className="text-sm text-blue-600 mt-1">
                        
                      </span>
                      <span className="text-xs text-gray-500 mt-3 px-4 py-1 bg-white rounded-full">
                        Supported formats: JPG, PNG
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            );

          case "processing":
            return (
              <div className="flex flex-col items-center justify-center min-h-[60vh] w-full">
                <div className="flex flex-col items-center gap-8 w-full max-w-md p-10 bg-white rounded-xl shadow-lg">
                  <h2 className="text-2xl font-bold text-gray-800 text-center">
                    Processing {dishName || "Your Dish"}...
                  </h2>
                  <div className="relative w-24 h-24">
                    <div className="absolute top-0 left-0 w-full h-full border-4 border-blue-200 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-full h-full border-4 border-blue-500 rounded-full animate-spin border-t-transparent"></div>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-600 mb-2">
                      Our AI is analyzing your image to identify individual ingredients.
                    </p>
                    <p className="text-sm text-gray-500">
                      This may take a moment...
                    </p>
                  </div>
                </div>
              </div>
            );

          case "segmenting":
          case "labeling":
            return (
              <div className="flex flex-col items-center w-full max-w-3xl">
                {/* Dish name card */}
                <div className="mb-6 w-full bg-white rounded-xl shadow-md p-5">
                  {!dishNameConfirmed ? (
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-gray-600">
                        What's the name of this dish?
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Enter dish name"
                          value={dishName}
                          onChange={(e) => setDishName(e.target.value)}
                          className="border border-gray-300 p-2 rounded-lg flex-grow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <Button
                          onClick={() => {
                            if (dishName.trim()) setDishNameConfirmed(true);
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
                          disabled={!dishName.trim()}
                        >
                          Confirm
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <h2 className="text-xl font-bold text-gray-800">
                        Dish: {dishName}
                      </h2>
                      <Button
                        onClick={() => setDishNameConfirmed(false)}
                        className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded-lg transition-colors"
                      >
                        Edit
                      </Button>
                    </div>
                  )}
                </div>

                {/* Step indicator */}
                <div className="mb-6 w-full bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-center gap-2">
                    <div className={`flex items-center ${step === "segmenting" ? "text-blue-700 font-medium" : "text-gray-400"}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step === "segmenting" ? "bg-blue-100" : "bg-gray-100"}`}>1</div>
                      <span>Segment</span>
                    </div>
                    <div className="w-8 h-0.5 bg-gray-200"></div>
                    <div className={`flex items-center ${step === "labeling" ? "text-blue-700 font-medium" : "text-gray-400"}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step === "labeling" ? "bg-blue-100" : "bg-gray-100"}`}>2</div>
                      <span>Label</span>
                    </div>
                  </div>
                </div>

                {step === "segmenting" && (
                  <div className="mb-6 flex flex-col items-center gap-4 w-full bg-white rounded-xl shadow-md p-6">
                    {isDrawingMode ? (
                      <>
                        <div className="p-4 bg-blue-50 rounded-lg w-full text-center mb-2 border border-blue-200">
                          <div className="flex items-center justify-center gap-2 mb-1">
                            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                            </svg>
                            <p className="font-medium text-blue-800">
                              Drawing Mode
                            </p>
                          </div>
                          <p className="text-sm text-blue-700">
                            Click on the image to add points around an ingredient
                          </p>
                          {currentRegion && (
                            <p className="text-sm mt-2 text-blue-600 bg-blue-100 p-2 rounded inline-block">
                              {currentRegion.points.length} vertices added
                              {currentRegion.points.length < 3
                                ? " (add at least 3 vertices)"
                                : " - ready to complete!"}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-3 w-full">
                          {currentRegion &&
                            currentRegion.points.length >= 3 && (
                              <Button
                                onClick={() => {
                                  if (
                                    currentRegion &&
                                    currentRegion.points.length >= 3
                                  ) {
                                    setCurrentRegion({
                                      ...currentRegion,
                                      isComplete: true,
                                    });
                                  }
                                }}
                                className="bg-green-600 hover:bg-green-700 px-4 py-3 rounded-lg text-white font-medium transition-colors flex items-center justify-center gap-2"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                Complete Shape
                              </Button>
                            )}

                          {currentRegion?.isComplete && (
                            <div className="mt-3 border-t border-gray-200 pt-4 w-full">
                              <p className="text-sm font-medium mb-2 text-gray-700">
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
                                  className="border border-gray-300 p-2 rounded-lg flex-grow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                  autoFocus
                                />
                                <Button
                                  onClick={handleCompletePolygon}
                                  disabled={!currentLabel}
                                  className={`px-4 py-2 rounded-lg transition-colors ${
                                    !currentLabel
                                      ? "bg-gray-300 text-gray-500"
                                      : "bg-green-600 hover:bg-green-700 text-white"
                                  }`}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          )}

                          <Button
                            onClick={cancelDrawing}
                            className="bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg text-white transition-colors mt-2"
                          >
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : isEditingVertices ? (
                      <>
                        <div className="p-4 bg-purple-50 rounded-lg w-full text-center mb-3 border border-purple-200">
                          <div className="flex items-center justify-center gap-2 mb-1">
                            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"></path>
                            </svg>
                            <p className="font-medium text-purple-800">
                              Vertex Editing Mode
                            </p>
                          </div>
                          <p className="text-sm text-purple-700">
                            Click on the polygon region to add new vertices
                          </p>
                        </div>
                        <div className="flex gap-3 w-full">
                          <Button
                            onClick={stopEditingVertices}
                            className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                            Done Editing
                          </Button>
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                            Delete Region
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-4 bg-gray-50 rounded-lg w-full mb-3 border border-gray-200">
                          <h3 className="font-medium text-gray-800 mb-2">Instructions:</h3>
                          <p className="text-sm text-gray-600">
                            1. Select a region to edit or add a new one
                          </p>
                          <p className="text-sm text-gray-600">
                            2. Use "Add Vertices" to fine-tune shapes
                          </p>
                          <p className="text-sm text-gray-600">
                            3. When finished, click "Finish Segment" to label ingredients
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 w-full sm:grid-cols-2">
                          <Button
                            onClick={startNewPolygon}
                            className="bg-blue-600 hover:bg-blue-700 px-4 py-2.5 rounded-lg text-white transition-colors flex items-center justify-center gap-1"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
                            </svg>
                            Add New Polygon
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={startEditingVertices}
                              className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded-lg text-white transition-colors flex items-center justify-center gap-2"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                            </svg>
                              Edit Vertices
                            </Button>
                          )}
                          <Button
                            onClick={() => setStep("labeling")}
                            className="bg-green-600 hover:bg-green-700 px-4 py-2.5 rounded-lg text-white transition-colors flex items-center justify-center gap-1"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                            </svg>
                            Finish Segment
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={handleDeleteRegion}
                              className="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-white transition-colors flex items-center justify-center gap-2"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                              </svg>
                              Delete Region
                            </Button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {step === "labeling" && (
                  <div className="mb-6 flex flex-col items-center gap-4 w-full bg-white rounded-xl shadow-md p-6">
                    <div className="p-4 bg-green-50 rounded-lg w-full mb-3 border border-green-200">
                      <h3 className="font-medium text-green-800 mb-2 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                        </svg>
                        Labeling Mode
                      </h3>
                      <p className="text-sm text-green-700">
                        Select a region in the image, then enter a name for that ingredient
                      </p>
                    </div>
                    <div className="flex flex-col w-full gap-4">
                      <div className="flex gap-2 items-center w-full">
                        <input
                          type="text"
                          placeholder="Enter ingredient name"
                          value={currentLabel}
                          onChange={(e) => setCurrentLabel(e.target.value)}
                          className="border border-gray-300 p-3 rounded-lg flex-grow focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
                          className={`px-4 py-3 rounded-lg transition-colors ${
                            selectedRegionIndex === null || !currentLabel
                              ? "bg-gray-300 text-gray-500"
                              : "bg-green-600 hover:bg-green-700 text-white"
                          } flex items-center gap-2`}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                          </svg>
                          Apply Label
                        </Button>
                      </div>
                      <div className="flex gap-3 w-full">
                        <Button
                          onClick={() => setStep("segmenting")}
                          className="bg-blue-600 hover:bg-blue-700 px-4 py-3 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 17l-5-5m0 0l5-5m-5 5h12"></path>
                          </svg>
                          Back to Segmenting
                        </Button>
                        {selectedRegionIndex !== null && (
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-red-600 hover:bg-red-700 px-4 py-3 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                            Delete Region
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Canvas area */}
                <div className="relative rounded-xl overflow-hidden shadow-lg bg-gray-100 mb-6">
                  <mod.Stage
                    width={canvasSize.width}
                    height={canvasSize.height}
                    onClick={handleStageClick}
                    style={{
                      touchAction:
                        isDrawingMode || isEditingVertices ? "none" : "auto",
                      cursor: isDrawingMode
                        ? "crosshair"
                        : isEditingVertices
                        ? "cell"
                        : "default",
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
                </div>

                {/* Ingredients list */}
                <div className="w-full bg-white rounded-xl shadow-md p-6 mb-6">
                  <h2 className="font-semibold text-lg mb-4 text-gray-800 border-b pb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                    </svg>
                    Ingredients in {dishName || "this dish"}
                  </h2>
                  {regions.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-gray-500">No ingredients labeled yet.</p>
                      <p className="text-sm text-gray-400 mt-1">Add polygons around ingredients to get started</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {regions.map((region, idx) => (
                        <div
                          key={idx}
                          className={`border p-3 rounded-lg ${
                            selectedRegionIndex === idx
                              ? "border-yellow-400 bg-yellow-50"
                              : "border-gray-200 bg-gray-50 hover:bg-gray-100"
                          } cursor-pointer transition-colors`}
                          onClick={() => setSelectedRegionIndex(idx)}
                        >
                          <div className="flex items-center">
                            <div
                              className="w-4 h-4 rounded-full mr-2"
                              style={{ backgroundColor: region.color }}
                            ></div>
                            <strong className="text-gray-700">
                              Ingredient #{idx + 1}
                            </strong>
                          </div>
                          <div className="ml-6 mt-1 text-sm">
                            <span className="text-gray-600">Label: </span>
                            {region.label ? (
                              <span className="font-medium">
                                {region.label}
                              </span>
                            ) : (
                              <span className="text-red-500 font-medium">
                                Unlabeled
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
        }
      };

      return <>{renderStepContent()}</>;
    };

    KonvaCanvasComponent.displayName = "KonvaCanvasComponent";
    return KonvaCanvasComponent;
  },
  { ssr: false }
);

// Track which colors have been used
const usedColors = new Set();

const getDistinctColor = () => {
  // Expanded color palette with 30 highly distinct colors
  const colors = [
    // Vibrant primary colors
    "#FF0000", // pure red
    "#00FF00", // pure green
    "#0000FF", // pure blue
    
    // Secondary colors
    "#FFFF00", // yellow
    "#00FFFF", // cyan
    "#FF00FF", // magenta
    
    // Tertiary colors
    "#FF8000", // orange
    "#80FF00", // chartreuse
    "#00FF80", // spring green
    "#0080FF", // azure
    "#8000FF", // violet
    "#FF0080", // rose
    
    // Dark variants
    "#800000", // dark red
    "#008000", // dark green
    "#000080", // navy blue
    "#808000", // olive
    "#008080", // teal
    "#800080", // purple
    
    // Light variants
    "#FFC0C0", // light red
    "#C0FFC0", // light green
    "#C0C0FF", // light blue
    
    // Unique hues
    "#A52A2A", // brown
    "#FFA500", // orange
    "#FFC0CB", // pink
    "#40E0D0", // turquoise
    "#ADFF2F", // green yellow
    "#FA8072", // salmon
    "#9370DB", // medium purple
    "#F0E68C", // khaki
    "#E6E6FA"  // lavender
  ];
  
  // First try to find an unused color
  const availableColors = colors.filter(color => !usedColors.has(color));
  
  if (availableColors.length > 0) {
    // If we have unused colors, pick one randomly
    const selectedColor = availableColors[Math.floor(Math.random() * availableColors.length)];
    usedColors.add(selectedColor);
    return selectedColor;
  } else {
    // If all colors are used, reset and start over
    usedColors.clear();
    const selectedColor = colors[Math.floor(Math.random() * colors.length)];
    usedColors.add(selectedColor);
    return selectedColor;
  }
};

export default function DrawingPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen flex flex-col items-center justify-start p-4 bg-gray-50">
      <div className="mb-6 w-full max-w-3xl flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"></path>
          </svg>
          NutriSnap
        </h1>
        <LogoutButton />
      </div>
      <div className="w-full max-w-3xl">
        <KonvaCanvas />
      </div>
    </main>
  );
}