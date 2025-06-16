/* eslint-disable react/no-unescaped-entities */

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
// test
// Define singaporeDishes and commonIngredients globally or import the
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
              stroke={isSelected ? "#FBBF24" : "rgba(0,0,0,0.3)"}
              strokeWidth={isSelected ? 3 : 2}
              closed
              opacity={0.7}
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
                  radius={6}
                  fill="white"
                  stroke="#3B82F6"
                  strokeWidth={3}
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
              fontSize={15}
              fontStyle="bold"
              fill="white"
              stroke="rgba(0,0,0,0.5)"
              strokeWidth={0}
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

  const handleSubmitLabeledImage = async () => {
  try {
    if (!dishName || regions.length === 0) {
      alert("⚠️ Please label at least one region and provide a dish name.");
      return;
    }

    // Convert canvas to base64 image
    const canvas = stageRef.current.getStage().toCanvas();
    const base64Image = canvas.toDataURL("image/jpeg", 0.9);

    // Prepare the payload
    const payload = {
      dishName,
      imageBase64: base64Image,
      regions: regions.map((r) => ({
        label: r.label,
        color: r.color,
        points: r.points,
      })),
    };

    // Send POST request to API
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text(); // Extract error message from response
      throw new Error(`Server responded with ${res.status}: ${errText}`);
    }

    const data = await res.json();
    console.log("📤 Upload result:", data);

    alert("✅ Submission successful!");
  } catch (err: unknown) {
    console.error("❌ Submit error:", err);

    if (err instanceof Error) {
      alert(`❌ Failed to submit labeled image: ${err.message}`);
    } else {
      alert("❌ Failed to submit labeled image. See console for details.");
    }
  }
};



      const renderStepContent = () => {
        switch (step) {
          case "upload":
            return (
              <div className="flex flex-col items-center justify-center min-h-[70vh] w-full">
                <div className="flex flex-col items-center gap-8 w-full max-w-lg p-12 bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl mx-auto border border-gray-100">
                  <div className="text-center">
                    <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
                      Upload Your Dish
                    </h2>
                    <p className="text-gray-600 text-lg max-w-md mx-auto">
                      Take a picture of your food and let our AI help identify
                      ingredients for nutritional analysis
                    </p>
                  </div>
                  <div className="w-full border-2 border-dashed border-blue-300 rounded-2xl p-12 text-center hover:border-blue-400 transition-all duration-300 bg-gradient-to-br from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 group cursor-pointer">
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
                      <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-12 w-12 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <span className="text-lg font-semibold text-gray-700 mb-2">
                        Click to upload image
                      </span>
                      <span className="text-sm text-gray-500">
                         Supported formats:
                      </span>
                      <div className="mt-4 flex gap-2 justify-center">
                        <span className="text-xs px-3 py-1 bg-white/80 rounded-full text-gray-600 shadow-sm">
                          JPG
                        </span>
                        <span className="text-xs px-3 py-1 bg-white/80 rounded-full text-gray-600 shadow-sm">
                          PNG
                        </span>
                        <span className="text-xs px-3 py-1 bg-white/80 rounded-full text-gray-600 shadow-sm">
                          HEIC
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            );

          case "processing":
            return (
              <div className="flex flex-col items-center justify-center min-h-[60vh] w-full">
                <div className="flex flex-col items-center gap-8 w-full max-w-md p-12 bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-gray-100">
                  <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-center">
                    Processing {dishName || "Your Dish"}...
                  </h2>
                  <div className="relative">
                    <div className="w-32 h-32">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse opacity-40"></div>
                      <div className="absolute inset-2 bg-white rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-transparent border-t-blue-500 border-r-purple-500 rounded-full animate-spin"></div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg
                        className="w-12 h-12 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="text-center space-y-3">
                    <p className="text-gray-600 text-lg">
                      Our AI is analyzing your image
                    </p>
                    <div className="flex items-center justify-center gap-1">
                      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                      <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                    </div>
                  </div>
                </div>
              </div>
            );

          case "segmenting":
          case "labeling":
            return (
              <div className="flex flex-col items-center w-full max-w-3xl space-y-6">
                {/* Dish Name Section */}
                <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                  {!dishNameConfirmed ? (
                    <div className="flex flex-col gap-3">
                      <label className="text-base font-semibold text-gray-700 flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        What's the name of this dish?
                      </label>
                      <div className="flex gap-3 items-start">
                        <Command className="flex-grow shadow-sm rounded-xl border border-gray-200">
                          <CommandInput
                            placeholder="Find / Enter dish name..."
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
                            className="text-base placeholder:text-sm sm:placeholder:text-base"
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
                                      className="cursor-pointer hover:bg-blue-50"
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
                          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl transition-all duration-200 font-semibold shadow-md hover:shadow-lg"
                          disabled={!dishName.trim()}
                        >
                          Confirm
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center shadow-md">
                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800">
                          {dishName}
                        </h2>
                      </div>
                      <Button
                        onClick={() => setDishNameConfirmed(false)}
                        className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl transition-colors font-medium"
                      >
                        Edit
                      </Button>
                    </div>
                  )}
                </div>

                {/* Progress Steps */}
                <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-md p-6 border border-gray-100">
                  <div className="flex items-center justify-center gap-4">
                    <div
                      className={`flex items-center ${
                        step === "segmenting"
                          ? "text-blue-700 font-semibold"
                          : "text-gray-400"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 transition-all duration-300 ${
                          step === "segmenting" 
                            ? "bg-gradient-to-br from-blue-500 to-purple-500 text-white shadow-lg scale-110" 
                            : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        1
                      </div>
                      <span className="text-lg">Segment</span>
                    </div>
                    <div className={`w-16 h-1 rounded-full transition-all duration-300 ${
                      step === "labeling" ? "bg-gradient-to-r from-blue-500 to-purple-500" : "bg-gray-200"
                    }`}></div>
                    <div
                      className={`flex items-center ${
                        step === "labeling"
                          ? "text-blue-700 font-semibold"
                          : "text-gray-400"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 transition-all duration-300 ${
                          step === "labeling" 
                            ? "bg-gradient-to-br from-blue-500 to-purple-500 text-white shadow-lg scale-110" 
                            : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        2
                      </div>
                      <span className="text-lg">Label</span>
                    </div>
                  </div>
                </div>

                {/* Action Panels */}
                {step === "segmenting" && (
                  <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                    {isDrawingMode ? (
                      <>
                        <div className="p-5 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl w-full text-center mb-4 border border-blue-200">
                          <div className="flex items-center justify-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center animate-pulse">
                              <svg
                                className="w-6 h-6 text-white"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                            </div>
                            <p className="text-lg font-bold text-blue-800">
                              Drawing Mode Active
                            </p>
                          </div>
                          <p className="text-base text-blue-700 mb-3">
                            Click on the image to add points around an ingredient
                          </p>
                          {currentRegion && (
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 rounded-full">
                              <span className="text-sm font-semibold text-blue-800">
                                {currentRegion.points.length} vertices
                              </span>
                              <span className="text-sm text-blue-600">
                                {currentRegion.points.length < 3
                                  ? "(need 3+)"
                                  : "✓ Ready"}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-3">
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
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-6 py-4 rounded-xl text-white font-semibold transition-all duration-200 flex items-center justify-center gap-3 shadow-md hover:shadow-lg"
                              >
                                <svg
                                  className="w-6 h-6"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                Complete Shape
                              </Button>
                            )}

                          {currentRegion?.isComplete && (
                            <div className="mt-4 border-t border-gray-200 pt-4">
                              <p className="text-base font-semibold mb-3 text-gray-700">
                                Name this ingredient:
                              </p>
                              <div className="flex gap-3 items-start">
                                <Command className="flex-grow shadow-sm rounded-xl border border-gray-200">
                                  <CommandInput
                                    placeholder="Find / Enter ingredient..."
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
                                    className="text-base"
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
                                                className="cursor-pointer hover:bg-green-50"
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
                                  className={`px-6 py-3 rounded-xl transition-all duration-200 font-semibold ${
                                    !currentLabel.trim()
                                      ? "bg-gray-300 text-gray-500"
                                      : "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg"
                                  }`}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          )}

                          <Button
                            onClick={cancelDrawing}
                            className="bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded-xl text-white transition-colors font-medium"
                          >
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : isEditingVertices ? (
                      <>
                        <div className="p-5 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl w-full text-center mb-4 border border-purple-200">
                          <div className="flex items-center justify-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                              <svg
                                className="w-6 h-6 text-white"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                                />
                              </svg>
                            </div>
                            <p className="text-lg font-bold text-purple-800">
                              Segment Editing Mode
                            </p>
                          </div>
                          <p className="text-base text-purple-700">
                            Click on the Segment region to add new vertices
                          </p>
                        </div>
                        <div className="flex gap-3">
                          <Button
                            onClick={stopEditingVertices}
                            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 px-5 py-3 rounded-xl text-white flex-1 transition-all duration-200 flex items-center justify-center gap-3 font-semibold shadow-md hover:shadow-lg"
                          >
                            <svg
                              className="w-6 h-6"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            Done Editing
                          </Button>
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 px-5 py-3 rounded-xl text-white flex-1 transition-all duration-200 flex items-center justify-center gap-3 font-semibold shadow-md hover:shadow-lg"
                          >
                            <svg
                              className="w-6 h-6"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            Delete Segment
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-5 bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl w-full mb-4 border border-gray-200">
                          <h3 className="font-bold text-gray-800 mb-3 text-lg flex items-center gap-2">
                            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Quick Guide
                          </h3>
                          <div className="space-y-2">
                            <p className="text-sm text-gray-600 flex items-start gap-2">
                              <span className="text-blue-600 font-bold">1.</span>
                              <span>Click "New Segment" to draw around ingredients</span>
                            </p>
                            <p className="text-sm text-gray-600 flex items-start gap-2">
                              <span className="text-purple-600 font-bold">2.</span>
                              <span>Select regions and use "Edit Segment" to refine shapes</span>
                            </p>
                            <p className="text-sm text-gray-600 flex items-start gap-2">
                              <span className="text-green-600 font-bold">3.</span>
                              <span>Click "Finish Segment" when ready to label</span>
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <Button
                            onClick={startNewPolygon}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-5 py-3.5 rounded-xl text-white transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-md hover:shadow-lg"
                          >
                            <svg
                              className="w-6 h-6"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 4v16m8-8H4"
                              />
                            </svg>
                            New Segment
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={startEditingVertices}
                              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 px-5 py-3.5 rounded-xl text-white transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-md hover:shadow-lg"
                            >
                              <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                              Edit Segment
                            </Button>
                          )}
                          <Button
                            onClick={() => setStep("labeling")}
                            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-5 py-3.5 rounded-xl text-white transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-md hover:shadow-lg"
                          >
                            <svg
                              className="w-6 h-6"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            Finish Segment
                          </Button>
                          {selectedRegionIndex !== null && (
                            <Button
                              onClick={handleDeleteRegion}
                              className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 px-5 py-3.5 rounded-xl text-white transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-md hover:shadow-lg"
                            >
                              <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                              Delete Segment
                            </Button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {step === "labeling" && (
                  <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                    <div className="p-5 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl w-full mb-4 border border-green-200">
                      <h3 className="font-bold text-green-800 mb-2 flex items-center gap-3 text-lg">
                        <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                            />
                          </svg>
                        </div>
                        Labeling Mode
                      </h3>
                      <p className="text-base text-green-700">
                        Select regions and add ingredient names to complete your dish analysis
                      </p>
                      {selectedRegionIndex !== null && regions[selectedRegionIndex] && (
                        <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-full">
                          <span className="text-sm font-semibold text-green-800">
                            Editing: Ingredient #{selectedRegionIndex + 1}
                          </span>
                          {regions[selectedRegionIndex].label && 
                            <span className="text-sm text-green-600">• {regions[selectedRegionIndex].label}</span>}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-4">
                      <div className="flex gap-3 items-stretch">
                        <Command className="flex-grow shadow-sm rounded-xl border border-gray-200">
                          <CommandInput
                            placeholder={
                              selectedRegionIndex !== null 
                                ? "Find / Edit ingredient..." 
                                : "Select region first"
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
                            className="text-base h-[52px] placeholder:text-sm sm:placeholder:text-base"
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
                                      className="cursor-pointer hover:bg-green-50"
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
                          className={`px-6 h-[52px] rounded-xl transition-all duration-200 font-semibold ${
                            selectedRegionIndex === null || !currentLabel.trim()
                              ? "bg-gray-300 text-gray-500"
                              : regions[selectedRegionIndex]?.label === currentLabel
                              ? "bg-gray-400 text-gray-600"
                              : "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg"
                          } flex items-center gap-3`}
                        >
                          <svg
                            className="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          {selectedRegionIndex !== null && regions[selectedRegionIndex]?.label === currentLabel ? "Update" : "Apply"}
                        </Button>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <Button
                          onClick={() => setStep("segmenting")}
                          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-6 py-3.5 rounded-xl text-white flex-1 transition-all duration-200 flex items-center justify-center gap-3 font-semibold shadow-md hover:shadow-lg"
                        >
                          <svg
                            className="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M11 17l-5-5m0 0l5-5m-5 5h12"
                            />
                          </svg>
                          Back to Segmenting
                        </Button>
                        {selectedRegionIndex !== null && (
                          <Button
                            onClick={handleDeleteRegion}
                            className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 px-6 py-3.5 rounded-xl text-white flex-1 transition-all duration-200 flex items-center justify-center gap-3 font-semibold shadow-md hover:shadow-lg"
                          >
                            <svg
                              className="w-6 h-6"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            Delete Segment
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Canvas */}
                <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-gray-100 to-gray-200 p-1">
                  <div className="rounded-2xl overflow-hidden bg-white">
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
                              strokeWidth={3}
                              dash={[8, 4]}
                              listening={false}
                            />
                            {currentRegion.points.map((point, idx) => (
                              <mod.Circle
                                key={`current-point-${idx}`}
                                x={point.x}
                                y={point.y}
                                radius={6}
                                fill="white"
                                stroke={currentRegion.color}
                                strokeWidth={2}
                                listening={false}
                              />
                            ))}
                          </>
                        )}
                      </mod.Layer>
                    </mod.Stage>
                  </div>
                </div>

                {/* Ingredients List */}
                <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                  <h2 className="font-bold text-xl mb-5 text-gray-800 border-b border-gray-200 pb-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center shadow-md">
                      <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                    </div>
                    Ingredients in {dishName || "this dish"}
                  </h2>
                  {regions.length === 0 ? (
                    <div className="p-8 bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl text-center border border-gray-200">
                      <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <p className="text-gray-500 text-lg font-medium">
                        No ingredients labeled yet
                      </p>
                      <p className="text-sm text-gray-400 mt-2">
                        Add polygons around ingredients to get started
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {regions.map((region, idx) => (
                        <div
                          key={region.id}
                          className={`border-2 p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                            selectedRegionIndex === idx
                              ? "border-amber-400 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-md transform scale-[1.02]"
                              : "border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300"
                          }`}
                          onClick={() => {
                            setSelectedRegionIndex(idx);
                            if (step === "labeling") {
                              setCurrentLabel(region.label || "");
                              setCurrentIngredientSuggestions([]);
                            }
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-6 h-6 rounded-full shadow-inner"
                                style={{ backgroundColor: region.color }}
                              ></div>
                              <strong className="text-gray-700 text-lg">
                                Ingredient #{idx + 1}
                              </strong>
                            </div>
                            {selectedRegionIndex === idx && (
                              <div className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
                                Selected
                              </div>
                            )}
                          </div>
                          <div className="ml-9 mt-2">
                            {region.label ? (
                              <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                {region.label}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-medium">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Unlabeled
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <Button
  onClick={handleSubmitLabeledImage}
  className="w-full mt-6 py-4 text-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl shadow-md hover:shadow-lg"
>
  Submit Dish with Ingredients
</Button>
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
    <main className="min-h-screen flex flex-col items-center justify-start p-6 bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100">
      <div className="mb-8 w-full max-w-3xl flex justify-between items-center">
<h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
            <svg
              className="w-7 h-7 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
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

