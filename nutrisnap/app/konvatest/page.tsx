"use client";

import { useRef, useState, memo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

// Define singaporeDishes and commonIngredients globally or import them
const singaporeDishes = [
  "Chicken Rice",
  "Chilli Crab",
  "Laksa",
  "Hokkien Mee",
  "Satay",
  "Char Kway Teow",
  "Roti Prata",
  "Nasi Lemak",
  "Bak Kut Teh",
  "Kaya Toast",
];

const commonIngredients = [
  "Chicken",
  "Beef",
  "Pork",
  "Fish",
  "Shrimp",
  "Tofu",
  "Egg",
  "Rice",
  "Noodles",
  "Bread",
  "Pasta",
  "Carrot",
  "Broccoli",
  "Spinach",
  "Onion",
  "Garlic",
  "Tomato",
  "Potato",
  "Bell Pepper",
  "Mushroom",
  "Cabbage",
  "Lettuce",
  "Cucumber",
  "Apple",
  "Banana",
  "Orange",
  "Cheese",
  "Milk",
  "Yogurt",
  "Soy Sauce",
  "Chilli",
  "Pepper",
  "Salt",
  "Sugar",
  "Oil",
  "Vinegar",
  "Herbs",
  "Spices",
];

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
        isDrawingMode,
      }: any) => {
        const isSelected = selectedRegionIndex === regionIdx;
        
        return (
          <>
            <mod.Line
              points={region.points.flatMap((p: any) => [p.x, p.y])}
              fill={region.color}
              stroke={isSelected ? "yellow" : "black"}
              strokeWidth={2}
              closed
              opacity={0.6}
              hitStrokeWidth={20}
              listening={!isDrawingMode}
              onClick={(e: any) => {
                if (isDrawingMode) return;
                e.cancelBubble = true;
                setSelectedRegionIndex(regionIdx);
                if (isEditingVertices && isSelected) {
                  handleEdgeClick(e, regionIdx);
                }
              }}
              onTap={(e: any) => {
                if (isDrawingMode) return;
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
                setSelectedRegionIndex(regionIdx);
                if (isEditingVertices && isSelected) {
                  handleEdgeClick(e, regionIdx);
                }
              }}
              onTouchStart={(e: any) => {
                if (isDrawingMode) return;
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onTouchEnd={(e: any) => {
                if (isDrawingMode) return;
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
              }}
            />
            {isSelected &&
              !isDrawingMode &&
              region.points.map((point: any, pointIdx: number) => (
                <mod.Circle
                  key={`handle-${region.id}-${pointIdx}`}
                  x={point.x}
                  y={point.y}
                  radius={8}
                  fill="white"
                  stroke="black"
                  strokeWidth={2}
                  draggable
                  hitStrokeWidth={16}
                  onDragMove={(e: any) => handleDragMove(e, regionIdx, pointIdx)}
                  onClick={(e: any) => {
                    e.cancelBubble = true;
                    e.evt?.preventDefault?.();
                  }}
                  onTap={(e: any) => {
                    e.cancelBubble = true;
                    e.evt?.preventDefault?.();
                  }}
                  onTouchStart={(e: any) => {
                    e.cancelBubble = true;
                    e.evt?.preventDefault?.();
                  }}
                  onTouchEnd={(e: any) => {
                    e.cancelBubble = true;
                    e.evt?.preventDefault?.();
                  }}
                />
              ))}
            <mod.Text
              text={region.label || "Unlabeled"}
              fontSize={14}
              fill="white"
              listening={false}
              {...getPolygonCenter(region.points)}
            />
          </>
        );
      }
    );
    Region.displayName = "Region";

    const KonvaCanvasComponent = () => {
      // Flow states
      const [step, setStep] = useState<
        "upload" | "processing" | "segmenting" | "labeling"
      >("upload");
      const [dishName, setDishName] = useState("");
      const [dishNameConfirmed, setDishNameConfirmed] = useState(false);
      // State for dish search suggestions
      const [currentDishSuggestions, setCurrentDishSuggestions] = useState<
        string[]
      >([]);

      // Region ID counter for unique IDs
      const regionIdCounterRef = useRef(0);
      const generateRegionId = () => {
        regionIdCounterRef.current += 1;
        return `region-${Date.now()}-${regionIdCounterRef.current}`;
      };

      // Canvas states
      const [regions, setRegions] = useState<
        {
          id: string;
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
      const [currentIngredientSuggestions, setCurrentIngredientSuggestions] =
        useState<string[]>([]);
      const [selectedRegionIndex, setSelectedRegionIndex] = useState<
        number | null
      >(null);
      const stageRef = useRef<any>(null);
      const [canvasSize, setCanvasSize] = useState({ width: 640, height: 640 });
      const [isLoading, setIsLoading] = useState(false);
      const [isDrawingMode, setIsDrawingMode] = useState(false);
      const [isEditingVertices, setIsEditingVertices] = useState(false);

      // Add useEffect to update label when selection changes in labeling mode
      useEffect(() => {
        if (step === "labeling" && selectedRegionIndex !== null && regions[selectedRegionIndex]) {
          setCurrentLabel(regions[selectedRegionIndex].label || "");
          setCurrentIngredientSuggestions([]);
        }
      }, [selectedRegionIndex, step, regions]);

      // useEffect to clean up when switching modes
      useEffect(() => {
        if (stageRef.current) {
          const stage = stageRef.current.getStage();
          stage.batchDraw();
        }
      }, [isDrawingMode, isEditingVertices, step]);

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

        // Force stage to update its pointer events
        if (stageRef.current) {
          stageRef.current.getStage().listening(true);
        }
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

      const handleEdgeClick = (e: any, regionIdx: number) => {
        const stage = e.target.getStage();
        const pos = stage.getPointerPosition();
        if (!pos) return;
        const region = regions[regionIdx];
        const points = region.points;
        let minDistance = Infinity;
        let insertIndex = -1;
        for (let i = 0; i < points.length; i++) {
          const nextIdx = (i + 1) % points.length;
          const p1 = points[i];
          const p2 = points[nextIdx];
          const distance = distToSegment(pos, p1, p2);
          if (distance < minDistance) {
            minDistance = distance;
            insertIndex = nextIdx;
          }
        }
        if (insertIndex !== -1) {
          setRegions((prev) => {
            const updated = [...prev];
            const newPoints = [...updated[regionIdx].points];
            newPoints.splice(insertIndex, 0, pos);
            updated[regionIdx] = { ...updated[regionIdx], points: newPoints };
            return updated;
          });
        }
      };

      const distToSegment = (
        p: { x: number; y: number },
        v: { x: number; y: number },
        w: { x: number; y: number }
      ) => {
        const l2 = dist2(v, w);
        if (l2 === 0) return dist2(p, v);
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

      const dist2 = (
        v: { x: number; y: number },
        w: { x: number; y: number }
      ) => {
        return Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
      };

      const handleStageClick = (e: any) => {
        // Don't process if the event was already handled
        if (e.cancelBubble) return;
        
        e.cancelBubble = true;

        if (e.evt) {
          e.evt.preventDefault();
          e.evt.stopPropagation();
        }

        const stage = e.target.getStage();
        const pos = stage.getPointerPosition();

        if (!pos) return;

        if (step === "segmenting") {
          if (isDrawingMode) {
            setCurrentRegion((prev) => {
              if (!prev) return { points: [pos], color: getDistinctColor() };
              return { ...prev, points: [...prev.points, pos] };
            });
          } else {
            // Check if we clicked on the stage background
            const clickedOnStage = e.target === stage || 
                                  e.target.getClassName() === 'Rect' ||
                                  e.target.getLayer() === null;
            
            if (clickedOnStage) {
              setSelectedRegionIndex(null);
              setIsEditingVertices(false);
              // Clear label when deselecting in labeling mode
              if (step === "labeling" as string) {
                setCurrentLabel("");
                setCurrentIngredientSuggestions([]);
              }
            }
          }
        } else if (step === "labeling") {
          const clickedOnStage = e.target === stage || 
                                e.target.getClassName() === 'Rect' ||
                                e.target.getLayer() === null;
          
          if (clickedOnStage) {
            setSelectedRegionIndex(null);
            setIsEditingVertices(false);
            // Clear label when deselecting in labeling mode
            setCurrentLabel("");
            setCurrentIngredientSuggestions([]);
          }
        }
      };

      const handleDragMove = (e: any, regionIdx: number, pointIdx: number) => {
        const pos = e.target.position();
        setRegions((prev) => {
          const updated = [...prev];
          // Ensure we're not creating duplicate regions
          if (updated[regionIdx]) {
            updated[regionIdx] = {
              ...updated[regionIdx],
              points: updated[regionIdx].points.map((p, idx) => 
                idx === pointIdx ? pos : p
              )
            };
          }
          return updated;
        });
      };

      const handleDeleteRegion = () => {
        if (selectedRegionIndex !== null) {
          const colorToRemove = regions[selectedRegionIndex].color;
          
          // Store the ID of the next region to select (if any)
          const nextIndex = selectedRegionIndex > 0 ? selectedRegionIndex - 1 : 
                           regions.length > 1 ? 0 : null;
          
          setRegions((prev) =>
            prev.filter((_, idx) => idx !== selectedRegionIndex)
          );
          
          usedColors.delete(colorToRemove);
          
          // Clear all states
          setSelectedRegionIndex(null);
          setCurrentLabel("");
          setIsEditingVertices(false);
          setIsDrawingMode(false);
          
          // Force stage to re-render and reset event listeners
          if (stageRef.current) {
            const stage = stageRef.current.getStage();
            stage.listening(false);
            stage.batchDraw();
            
            // Re-enable listening after a brief delay
            requestAnimationFrame(() => {
              stage.listening(true);
              stage.batchDraw();
              
              // Optionally select the next region
              if (nextIndex !== null) {
                setTimeout(() => {
                  setSelectedRegionIndex(nextIndex);
                }, 100);
              }
            });
          }
        }
      };

      const handleCompletePolygon = () => {
        if (currentRegion && currentRegion.points.length >= 3 && currentLabel) {
          const newRegion = {
            id: generateRegionId(),
            points: currentRegion.points,
            color: currentRegion.color,
            label: currentLabel,
          };
          
          setRegions((prev) => {
            // Check for duplicate regions by comparing points
            const isDuplicate = prev.some(region => 
              region.points.length === newRegion.points.length &&
              region.points.every((p, idx) => 
                p.x === newRegion.points[idx].x && 
                p.y === newRegion.points[idx].y
              )
            );
            
            if (isDuplicate) {
              console.warn("Duplicate region detected, skipping");
              return prev;
            }
            
            return [...prev, newRegion];
          });
          
          setCurrentRegion(null);
          setCurrentLabel("");
          setIsDrawingMode(false);
          setCurrentIngredientSuggestions([]);
        }
      };

      const handleUploadImage = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        // Reset all states when uploading a new image
        setRegions([]);
        setCurrentRegion(null);
        setSelectedRegionIndex(null);
        setIsEditingVertices(false);
        setIsDrawingMode(false);
        setCurrentLabel("");
        setCurrentIngredientSuggestions([]);
        usedColors.clear(); // Clear used colors
        
        setStep("processing");
        setIsLoading(true);
        const img = new window.Image();
        const url = URL.createObjectURL(file);
        img.src = url;
        img.onload = () => {
          const screenWidth = window.innerWidth;
          const safeMargin = 32;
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
              fetch("https://yugosaito4--sam-fastapi-serve.modal.run/segment", {
                method: "POST",
                body: form,
              })
                .then((res) => res.json())
                .then((data) => {
                  setIsLoading(false);
                  if (!Array.isArray(data.polygons)) {
                    console.error("Unexpected SAM response:", data);
                    setRegions([]); // Ensure regions is empty on error
                    return;
                  }
                  
                  // Clear colors again before generating new regions
                  usedColors.clear();
                  
                  const autoRegions = data.polygons.map((poly: any) => ({
                    id: generateRegionId(),
                    points: poly.polygon,
                    label: "",
                    color: getDistinctColor(),
                  }));
                  
                  // Replace regions instead of appending
                  setRegions(autoRegions);
                  setStep("segmenting");
                })
                .catch((err) => {
                  console.error("SAM segmentation error:", err);
                  setIsLoading(false);
                  setRegions([]); // Clear regions on error
                  setStep("segmenting");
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
                    Take a picture of your food and let our AI help identify
                    ingredients for nutritional analysis.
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
                      <span className="text-sm text-blue-600 mt-1"></span>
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
                      Our AI is analyzing your image to identify individual
                      ingredients.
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
                <div className="mb-6 w-full bg-white rounded-xl shadow-md p-5">
                  {!dishNameConfirmed ? (
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-gray-600">
                        What&apos;s the name of this dish?
                      </label>
                      <div className="flex gap-2 items-start">
                        <Command className="flex-grow">
                          <CommandInput
                            placeholder="Search or enter dish name..."
                            value={dishName}
                            onValueChange={(search) => {
                              setDishName(search);
                              if (search.trim()) {
                                setCurrentDishSuggestions(
                                  singaporeDishes.filter((dish) =>
                                    dish
                                      .toLowerCase()
                                      .includes(search.toLowerCase())
                                  )
                                );
                              } else {
                                setCurrentDishSuggestions([]);
                              }
                            }}
                          />
                          {dishName.trim() &&
                            currentDishSuggestions.length > 0 && (
                              <CommandList>
                                <CommandEmpty>No results found.</CommandEmpty>
                                <CommandGroup>
                                  {currentDishSuggestions.map((dish) => (
                                    <CommandItem
                                      key={dish}
                                      onSelect={() => {
                                        setDishName(dish);
                                        setCurrentDishSuggestions([]);
                                      }}
                                    >
                                      {dish}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            )}
                        </Command>
                        <Button
                          onClick={() => {
                            if (dishName.trim()) setDishNameConfirmed(true);
                            setCurrentDishSuggestions([]);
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

                <div className="mb-6 w-full bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className={`flex items-center ${
                        step === "segmenting"
                          ? "text-blue-700 font-medium"
                          : "text-gray-400"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${
                          step === "segmenting" ? "bg-blue-100" : "bg-gray-100"
                        }`}
                      >
                        1
                      </div>
                      <span>Segment</span>
                    </div>
                    <div className="w-8 h-0.5 bg-gray-200"></div>
                    <div
                      className={`flex items-center ${
                        step === "labeling"
                          ? "text-blue-700 font-medium"
                          : "text-gray-400"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${
                          step === "labeling" ? "bg-blue-100" : "bg-gray-100"
                        }`}
                      >
                        2
                      </div>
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
                            <svg
                              className="w-5 h-5 text-blue-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              ></path>
                            </svg>
                            <p className="font-medium text-blue-800">
                              Drawing Mode
                            </p>
                          </div>
                          <p className="text-sm text-blue-700">
                            Click on the image to add points around an
                            ingredient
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
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M5 13l4 4L19 7"
                                  ></path>
                                </svg>
                                Complete Shape
                              </Button>
                            )}

                          {currentRegion?.isComplete && (
                            <div className="mt-3 border-t border-gray-200 pt-4 w-full">
                              <p className="text-sm font-medium mb-2 text-gray-700">
                                Name this ingredient:
                              </p>
                              <div className="flex gap-2 items-start w-full">
                                <Command className="flex-grow">
                                  <CommandInput
                                    placeholder="Search or enter ingredient..."
                                    value={currentLabel}
                                    onValueChange={(search) => {
                                      setCurrentLabel(search);
                                      if (search.trim()) {
                                        setCurrentIngredientSuggestions(
                                          commonIngredients.filter((ing) =>
                                            ing
                                              .toLowerCase()
                                              .includes(search.toLowerCase())
                                          )
                                        );
                                      } else {
                                        setCurrentIngredientSuggestions([]);
                                      }
                                    }}
                                    autoFocus
                                  />
                                  {currentLabel.trim() &&
                                    currentIngredientSuggestions.length > 0 && (
                                      <CommandList>
                                        <CommandEmpty>
                                          No results found.
                                        </CommandEmpty>
                                        <CommandGroup>
                                          {currentIngredientSuggestions.map(
                                            (ing) => (
                                              <CommandItem
                                                key={ing}
                                                onSelect={() => {
                                                  setCurrentLabel(ing);
                                                  setCurrentIngredientSuggestions(
                                                    []
                                                  );
                                                }}
                                              >
                                                {ing}
                                              </CommandItem>
                                            )
                                          )}
                                        </CommandGroup>
                                      </CommandList>
                                    )}
                                </Command>
                                <Button
                                  onClick={handleCompletePolygon}
                                  disabled={!currentLabel.trim()}
                                  className={`px-4 py-2 rounded-lg transition-colors ${
                                    !currentLabel.trim()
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
                            <svg
                              className="w-5 h-5 text-purple-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                              ></path>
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
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M5 13l4 4L19 7"
                              ></path>
                            </svg>
                            Done Editing
                          </Button>
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              ></path>
                            </svg>
                            Delete Region
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-4 bg-gray-50 rounded-lg w-full mb-3 border border-gray-200">
                          <h3 className="font-medium text-gray-800 mb-2">
                            Instructions:
                          </h3>
                          <p className="text-sm text-gray-600">
                            1. Select a region to edit or add a new one
                          </p>
                          <p className="text-sm text-gray-600">
                            2. Use &quot;Add Vertices&quot; to fine-tune shapes
                          </p>
                          <p className="text-sm text-gray-600">
                            3. When finished, click &quot;Finish Segment&quot;
                            to label ingredients
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 w-full sm:grid-cols-2">
                          <Button
                            onClick={startNewPolygon}
                            className="bg-blue-600 hover:bg-blue-700 px-4 py-2.5 rounded-lg text-white transition-colors flex items-center justify-center gap-1"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 4v16m8-8H4"
                              ></path>
                            </svg>
                            Add New Polygon
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={startEditingVertices}
                              className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded-lg text-white transition-colors flex items-center justify-center gap-2"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                ></path>
                              </svg>
                              Edit Vertices
                            </Button>
                          )}
                          <Button
                            onClick={() => setStep("labeling")}
                            className="bg-green-600 hover:bg-green-700 px-4 py-2.5 rounded-lg text-white transition-colors flex items-center justify-center gap-1"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                              ></path>
                            </svg>
                            Finish Segment
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={handleDeleteRegion}
                              className="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-white transition-colors flex items-center justify-center gap-2"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                ></path>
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
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          ></path>
                        </svg>
                        Labeling Mode
                      </h3>
                      <p className="text-sm text-green-700">
                        Select a region in the image, then enter a name for that
                        ingredient
                      </p>
                      {selectedRegionIndex !== null && regions[selectedRegionIndex] && (
                        <p className="text-sm text-green-600 mt-2 bg-green-100 px-3 py-1 rounded-full inline-block">
                          Editing: Ingredient #{selectedRegionIndex + 1}
                          {regions[selectedRegionIndex].label && 
                            ` - ${regions[selectedRegionIndex].label}`}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col w-full gap-4">
                      <div className="flex gap-2 items-start w-full">
                        <Command className="flex-grow">
                          <CommandInput
                            placeholder={
                              selectedRegionIndex !== null 
                                ? "Edit ingredient name or search..." 
                                : "Select a region first, then enter ingredient name"
                            }
                            value={currentLabel}
                            onValueChange={(search) => {
                              setCurrentLabel(search);
                              if (search.trim()) {
                                setCurrentIngredientSuggestions(
                                  commonIngredients.filter((ing) =>
                                    ing
                                      .toLowerCase()
                                      .includes(search.toLowerCase())
                                  )
                                );
                              } else {
                                setCurrentIngredientSuggestions([]);
                              }
                            }}
                            disabled={selectedRegionIndex === null}
                          />
                          {currentLabel.trim() &&
                            currentIngredientSuggestions.length > 0 && (
                              <CommandList>
                                <CommandEmpty>No results found.</CommandEmpty>
                                <CommandGroup>
                                  {currentIngredientSuggestions.map((ing) => (
                                    <CommandItem
                                      key={ing}
                                      onSelect={() => {
                                        setCurrentLabel(ing);
                                        setCurrentIngredientSuggestions([]);
                                      }}
                                    >
                                      {ing}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            )}
                        </Command>
                        <Button
                          onClick={() => {
                            if (selectedRegionIndex !== null && currentLabel) {
                              setRegions((prev) => {
                                const updated = [...prev];
                                updated[selectedRegionIndex].label =
                                  currentLabel;
                                return updated;
                              });
                              setCurrentLabel("");
                              setCurrentIngredientSuggestions([]);
                            }
                          }}
                          disabled={
                            selectedRegionIndex === null || !currentLabel.trim()
                          }
                          className={`px-4 py-3 rounded-lg transition-colors ${
                            selectedRegionIndex === null || !currentLabel.trim()
                              ? "bg-gray-300 text-gray-500"
                              : regions[selectedRegionIndex]?.label === currentLabel
                              ? "bg-gray-400 text-gray-600"
                              : "bg-green-600 hover:bg-green-700 text-white"
                          } flex items-center gap-2`}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M5 13l4 4L19 7"
                            ></path>
                          </svg>
                          {selectedRegionIndex !== null && regions[selectedRegionIndex]?.label === currentLabel ? "Update Label" : "Apply Label"}
                        </Button>
                      </div>
                      <div className="flex gap-3 w-full">
                        <Button
                          onClick={() => setStep("segmenting")}
                          className="bg-blue-600 hover:bg-blue-700 px-4 py-3 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M11 17l-5-5m0 0l5-5m-5 5h12"
                            ></path>
                          </svg>
                          Back to Segmenting
                        </Button>
                        {selectedRegionIndex !== null && (
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-red-600 hover:bg-red-700 px-4 py-3 rounded-lg text-white flex-1 transition-colors flex items-center justify-center gap-2"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              ></path>
                            </svg>
                            Delete Region
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="relative rounded-xl overflow-hidden shadow-lg bg-gray-100 mb-6">
                  <mod.Stage
                    width={canvasSize.width}
                    height={canvasSize.height}
                    onClick={handleStageClick}
                    onTap={handleStageClick}
                    onTouchStart={(e: any) => {
                      if (isDrawingMode || isEditingVertices) {
                        e.evt?.preventDefault?.();
                      }
                    }}
                    onTouchEnd={(e: any) => {
                      if (isDrawingMode || isEditingVertices) {
                        e.evt?.preventDefault?.();
                      }
                    }}
                    onTouchMove={(e: any) => {
                      if (isDrawingMode || isEditingVertices || selectedRegionIndex !== null) {
                        e.evt?.preventDefault?.();
                      }
                    }}
                    style={{
                      touchAction: isDrawingMode || isEditingVertices || selectedRegionIndex !== null
                        ? "none"
                        : "manipulation",
                      cursor: isDrawingMode
                        ? "crosshair"
                        : isEditingVertices
                        ? "cell"
                        : "default",
                      userSelect: "none",
                      WebkitUserSelect: "none",
                      WebkitTouchCallout: "none",
                    }}
                    ref={stageRef}
                  >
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
                    <mod.Layer listening={!isDrawingMode}>
                      {regions.map((region, regionIdx) => (
                        <Region
                          key={region.id}
                          region={region}
                          regionIdx={regionIdx}
                          selectedRegionIndex={selectedRegionIndex}
                          handleDragMove={handleDragMove}
                          setSelectedRegionIndex={setSelectedRegionIndex}
                          getPolygonCenter={getPolygonCenter}
                          isEditingVertices={isEditingVertices}
                          handleEdgeClick={handleEdgeClick}
                          isDrawingMode={isDrawingMode}
                        />
                      ))}
                    </mod.Layer>
                    <mod.Layer>
                      {isDrawingMode && (
                        <mod.Rect
                          width={canvasSize.width}
                          height={canvasSize.height}
                          fill="transparent"
                          onClick={handleStageClick}
                          onTap={handleStageClick}
                          listening={isDrawingMode}
                        />
                      )}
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

                <div className="w-full bg-white rounded-xl shadow-md p-6 mb-6">
                  <h2 className="font-semibold text-lg mb-4 text-gray-800 border-b pb-2 flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      ></path>
                    </svg>
                    Ingredients in {dishName || "this dish"}
                  </h2>
                  {regions.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-gray-500">
                        No ingredients labeled yet.
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Add polygons around ingredients to get started
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {regions.map((region, idx) => (
                        <div
                          key={region.id}
                          className={`border p-3 rounded-lg ${
                            selectedRegionIndex === idx
                              ? "border-yellow-400 bg-yellow-50"
                              : "border-gray-200 bg-gray-50 hover:bg-gray-100"
                          } cursor-pointer transition-colors`}
                          onClick={() => {
                            setSelectedRegionIndex(idx);
                            if (step === "labeling") {
                              setCurrentLabel(region.label || "");
                              setCurrentIngredientSuggestions([]); // Clear suggestions when selecting a region
                            }
                          }}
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

const usedColors = new Set();
const getDistinctColor = () => {
  const colors = [
    "#FF0000",
    "#00FF00",
    "#0000FF",
    "#FFFF00",
    "#00FFFF",
    "#FF00FF",
    "#FF8000",
    "#80FF00",
    "#00FF80",
    "#0080FF",
    "#8000FF",
    "#FF0080",
    "#800000",
    "#008000",
    "#000080",
    "#808000",
    "#008080",
    "#800080",
    "#FFC0C0",
    "#C0FFC0",
    "#C0C0FF",
    "#A52A2A",
    "#FFA500",
    "#FFC0CB",
    "#40E0D0",
    "#ADFF2F",
    "#FA8072",
    "#9370DB",
    "#F0E68C",
    "#E6E6FA",
  ];
  const availableColors = colors.filter((color) => !usedColors.has(color));
  if (availableColors.length > 0) {
    const selectedColor =
      availableColors[Math.floor(Math.random() * availableColors.length)];
    usedColors.add(selectedColor);
    return selectedColor;
  } else {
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
          <svg
            className="w-7 h-7 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
            ></path>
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