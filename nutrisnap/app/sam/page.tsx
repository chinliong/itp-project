/* eslint-disable react/no-unescaped-entities */

"use client";

import dynamic from "next/dynamic";
import React, {
  useCallback,
  useRef,
  useState,
  useEffect,
  memo,
  useMemo,
} from "react";
import Konva from "konva";
import LogoutButton from "@/components/LogoutButton";
import {
  Stage,
  Layer,
  Line,
  Circle,
  Text,
  Rect,
  Image as KonvaImage,
}
 from "react-konva";
import JSZip from "jszip";
import { extractPolygons } from "@/lib/processMask";

interface Polygon {
  id: string;
  label: string;
  polygon: { x: number; y: number }[];
  color: string;
}

interface NutritionFacts {
  ingredient: string;
  portion: string;
  macros: {
    // calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

// REMOVE these hardcoded arrays. They will be replaced by dynamic data.
// const singaporeDishes = [...]
// const commonIngredients = [...]

// Command components for autocomplete (keep as is)
const Command = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => <div className={`relative z-[9998] ${className}`}>{children}</div>;

const CommandInput = ({
  placeholder,
  value,
  onValueChange,
  disabled,
  autoFocus,
  className,
}: {
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
}) => (
  <input
    type="text"
    placeholder={placeholder}
    value={value}
    onChange={(e) => onValueChange(e.target.value)}
    disabled={disabled}
    autoFocus={autoFocus}
    className={`w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 ${className}`}
  />
);

const CommandList = ({ children }: { children: React.ReactNode }) => (
  <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg mt-1 shadow-xl z-[9999] max-h-48 overflow-y-auto">
    {children}
  </div>
);

const CommandEmpty = ({ children }: { children: React.ReactNode }) => (
  <div className="p-3 text-gray-500 text-center">{children}</div>
);

const CommandGroup = ({ children }: { children: React.ReactNode }) => (
  <div>{children}</div>
);

const CommandItem = ({
  children,
  onSelect,
  className,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  className?: string;
}) => (
  <div
    onClick={onSelect}
    className={`px-4 py-2 hover:bg-gray-100 cursor-pointer ${className}`}
  >
    {children}
  </div>
);

const Button = ({
  children,
  onClick,
  disabled,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
      disabled ? "opacity-50 cursor-not-allowed" : "hover:shadow-md"
    } ${className}`}
  >
    {children}
  </button>
);

// Color management (keep as is)
const usedColors = new Set<string>();

const getDistinctColor = (): string => {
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

// Region component for polygon rendering (keep as is)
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
    scaleX,
    scaleY,
  }: any) => {
    const isSelected = selectedRegionIndex === regionIdx;

    // Calculate responsive vertex size based on screen size and scale
    const vertexRadius = Math.max(4, Math.min(8, 6 / Math.min(scaleX, scaleY)));
    const hitAreaRadius = Math.max(20, vertexRadius * 2.2); // Larger hit area for touch

    return (
      <>
        <Line
          points={region.polygon.flatMap((p: any) => [
            p.x * scaleX,
            p.y * scaleY,
          ])}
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
          region.polygon.map((point: any, pointIdx: number) => (
            <Circle
              key={`handle-${region.id}-${pointIdx}`}
              x={point.x * scaleX}
              y={point.y * scaleY}
              radius={vertexRadius}
              fill="white"
              stroke="#3B82F6"
              strokeWidth={3}
              draggable
              hitStrokeWidth={hitAreaRadius}
              perfectDrawEnabled={false} // Improve performance on mobile
              shadowForStrokeEnabled={false} // Reduce rendering overhead
              onDragMove={(e: any) => {
                const newPos = e.target.position();
                handleDragMove(e, regionIdx, pointIdx, newPos);
              }}
              onClick={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onTap={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onTouchStart={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onTouchEnd={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onDragStart={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              onDragEnd={(e: any) => {
                e.cancelBubble = true;
                e.evt?.preventDefault?.();
                e.evt?.stopPropagation?.();
              }}
              // Ensure this vertex appears above other elements
              zIndex={1000 + pointIdx}
            />
          ))}
        <Text
          text={region.label || "Unlabeled"}
          fontSize={Math.max(12, Math.min(16, 14 / Math.min(scaleX, scaleY)))}
          fontStyle="bold"
          fill="white"
          stroke="rgba(0,0,0,0.8)"
          strokeWidth={1}
          listening={false}
          perfectDrawEnabled={false}
          {...getPolygonCenter(region.polygon, scaleX, scaleY)}
        />
      </>
    );
  }
);

Region.displayName = "Region";

export default function MistralSam2UploadPage() {
  // Flow states
  const [step, setStep] = useState<
    "upload" | "processing" | "segmenting" | "labeling"
  >("upload");
  const [dishName, setDishName] = useState("");
  const [dishNameConfirmed, setDishNameConfirmed] = useState(false);
  const [currentDishSuggestions, setCurrentDishSuggestions] = useState<
    string[]
  >([]);

  // NEW: State for dynamically loaded dishes and ingredients
  const [dynamicSingaporeDishes, setDynamicSingaporeDishes] = useState<
    string[]
  >([]);
  const [dynamicCommonIngredients, setDynamicCommonIngredients] = useState<
    string[]
  >([]);

  // Original states
  const [file, setFile] = useState<File | null>(null);
  const [imageURL, setImageURL] = useState<string>("");
  const [base64Image, setBase64Image] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [processTime, setProcessTime] = useState<number | null>(null);

  // Enhanced polygon states
  const [polygons, setPolygons] = useState<Polygon[]>([]);
  const [currentRegion, setCurrentRegion] = useState<{
    points: { x: number; y: number }[];
    color: string;
    isComplete?: boolean;
  } | null>(null);
  const [konvaImg, setKonvaImg] = useState<CanvasImageSource | undefined>(
    undefined
  );
  const [currentLabel, setCurrentLabel] = useState("");
  const [currentIngredientSuggestions, setCurrentIngredientSuggestions] =
    useState<string[]>([]);
  const [selectedRegionIndex, setSelectedRegionIndex] = useState<number | null>(
    null
  );
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [isEditingVertices, setIsEditingVertices] = useState(false);

  // Nutrition facts state
  const [nutritionFacts, setNutritionFacts] = useState<
    Map<string, NutritionFacts>
  >(new Map());
  const [loadingNutrition, setLoadingNutrition] = useState<Set<string>>(
    new Set()
  );

  // Canvas sizing states
  const [originalSize, setOriginalSize] = useState<{
    width: number;
    height: number;
  }>({ width: 1, height: 1 });
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 800 });

  // Region ID counter
  const regionIdCounterRef = useRef(0);
  const stageRef = useRef<any>(null);

  const generateRegionId = useCallback(() => {
    regionIdCounterRef.current += 1;
    return `region-${Date.now()}-${regionIdCounterRef.current}`;
  }, []);

  // Helper functions
  const getPolygonCenter = (
    points: { x: number; y: number }[],
    scaleX: number,
    scaleY: number
  ) => {
    const x =
      (points.reduce((sum, p) => sum + p.x, 0) / points.length) * scaleX;
    const y =
      (points.reduce((sum, p) => sum + p.y, 0) / points.length) * scaleY;
    return { x, y };
  };

  // Memoize the scaled size calculation (keep as is)
  const scaledSize = useMemo(() => {
    if (originalSize.width <= 1 || originalSize.height <= 1) {
      return { width: 800, height: 800, scaleX: 1, scaleY: 1 };
    }

    const screenWidth =
      typeof window !== "undefined" ? window.innerWidth : 1024;
    const safeMargin = 32;
    const maxAllowedWidth = Math.min(800, screenWidth - safeMargin);
    const scale =
      maxAllowedWidth / Math.max(originalSize.width, originalSize.height);
    const width = Math.round(originalSize.width * scale);
    const height = Math.round(originalSize.height * scale);

    return {
      width,
      height,
      scaleX: scale,
      scaleY: scale,
    };
  }, [originalSize.width, originalSize.height]);

  const { width, height, scaleX, scaleY } = scaledSize;


  function getPolygonArea(polygon: { x: number; y: number }[]): number {
  let area = 0;
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += polygon[i].x * polygon[j].y - polygon[j].x * polygon[i].y;
  }
  return Math.abs(area / 2);
  }






  // Add useEffect to update label when selection changes in labeling mode (keep as is)
  useEffect(() => {
    if (
      step === "labeling" &&
      selectedRegionIndex !== null &&
      polygons[selectedRegionIndex]
    ) {
      setCurrentLabel(polygons[selectedRegionIndex].label || "");
      setCurrentIngredientSuggestions([]);
    }
  }, [selectedRegionIndex, step, polygons]);

  // useEffect to clean up when switching modes (keep as is)
  useEffect(() => {
    if (stageRef.current) {
      const stage = stageRef.current.getStage();
      stage.batchDraw();
    }
  }, [isDrawingMode, isEditingVertices, step]);

  // Convert base64 to string helper (keep as is)
  const toBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // File handling with improved canvas sizing (keep as is)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const newFile = e.target.files[0];
      setFile(newFile);
      const url = URL.createObjectURL(newFile);
      setImageURL(url);

      // Reset all states when uploading a new image
      setPolygons([]);
      setCurrentRegion(null);
      setSelectedRegionIndex(null);
      setIsEditingVertices(false);
      setIsDrawingMode(false);
      setCurrentLabel("");
      setCurrentIngredientSuggestions([]);
      usedColors.clear();

      setStep("processing");
      setLoading(true);

      const img = new window.Image();
      img.src = url;
      img.onload = () => {
        // Set original image dimensions for scaling calculations
        setOriginalSize({ width: img.width, height: img.height });

        // Calculate display size
        const screenWidth = window.innerWidth;
        const safeMargin = 32;
        const maxAllowedWidth = Math.min(800, screenWidth - safeMargin);
        const scale = maxAllowedWidth / Math.max(img.width, img.height);
        const cw = Math.round(img.width * scale);
        const ch = Math.round(img.height * scale);
        setCanvasSize({ width: cw, height: ch });

        // Create scaled canvas for display
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, cw, ch);

        // Set the display image
        const previewImg = new window.Image();
        previewImg.src = canvas.toDataURL("image/jpeg", 0.9);
        previewImg.onload = () => setKonvaImg(previewImg);
      };
    }
  };

  useEffect(() => {
    if (!imageURL) return;
    const img = new window.Image();
    img.src = imageURL;
    img.onload = () => {
      // This will be handled in handleFileChange now
    };
  }, [imageURL]);

  // API calls adapted for Mistral and SAM2 (keep as is)
  const handleUpload = useCallback(async () => {
    if (!file) return;

    const base64 = await toBase64(file);
    const base64String = base64.split(",")[1];
    setBase64Image(base64String); // Store base64 image for nutrition estimation

    setLoading(true);
    setProcessTime(null);
    const startTime = performance.now();

    try {
      // Upload image to get assetId
      const uploadRes = await fetch("/api/image-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64String }),
      });
      const { assetId } = await uploadRes.json();

      // Mistral detection
      const detectRes = await fetch("/api/detections/mistral-detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64String }),
      });
      const { items } = await detectRes.json();

      // SAM2 segmentation
      const samRes = await fetch("/api/detections/sam2-segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId, items }),
      });

      if (!samRes.ok) throw new Error("SAM2 call failed");

      // Process SAM2 response (zip file)
      const blob = await samRes.blob();
      const zip = await JSZip.loadAsync(blob);
      const responseText = await zip.file(/\.response$/i)[0].async("string");
      const responseJson = JSON.parse(responseText);

      const frameWidth = responseJson.choices[0].message.content.frame_width;
      const frameHeight = responseJson.choices[0].message.content.frame_height;
      const flatMask = responseJson.choices[0].message.content.mask;
      const objects = responseJson.choices[0].message.content.objects;

      // Convert flat mask to 2D array
      const mask2D: number[][] = [];
      for (let y = 0; y < frameHeight; y++) {
        mask2D.push(flatMask.slice(y * frameWidth, (y + 1) * frameWidth));
      }

      // Extract polygons from mask
      const extractedPolygons = extractPolygons(mask2D, objects, 8.0);

      // Format polygons to match our interface
      usedColors.clear();
      const formattedPolygons: Polygon[] = extractedPolygons.map(
        (poly: any) => ({
          id: poly.id,
          label: poly.label || "",
          polygon: poly.points
            .map((p: number[], idx: number) =>
              idx % 2 === 0
                ? { x: poly.points[idx], y: poly.points[idx + 1] || 0 }
                : null
            )
            .filter((p: any) => p !== null),
          color: getDistinctColor(),
        })
      );

      setPolygons(formattedPolygons);

      // Automatically fetch nutrition facts for all detected ingredients
      formattedPolygons.forEach((polygon: Polygon) => {
        if (polygon.label && polygon.label.trim()) {
          fetchNutritionFacts(polygon.label, base64String);
        }
      });

      setStep("segmenting");

      const endTime = performance.now();
      setProcessTime((endTime - startTime) / 1000);
    } catch (err) {
      console.error("Upload failed", err);
      setPolygons([]);
      setStep("segmenting");
    } finally {
      setLoading(false);
    }
  }, [file, generateRegionId]);

  // Auto-upload when file is selected (keep as is)
  useEffect(() => {
    if (file && step === "processing") {
      handleUpload();
    }
  }, [handleUpload, file, step]);

  // Drawing and editing functions (keep as is)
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

  const handleStageClick = (e: any) => {
    if (e.cancelBubble) return;

    e.cancelBubble = true;
    if (e.evt) {
      e.evt.preventDefault();
      e.evt.stopPropagation();
    }

    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    if (!pos) return;

    // Convert display coordinates to original image coordinates
    const originalPos = {
      x: pos.x / scaleX,
      y: pos.y / scaleY,
    };

    if (step === "segmenting") {
      if (isDrawingMode) {
        setCurrentRegion((prev) => {
          if (!prev)
            return { points: [originalPos], color: getDistinctColor() };
          return { ...prev, points: [...prev.points, originalPos] };
        });
      } else {
        const clickedOnStage =
          e.target === stage ||
          e.target.getClassName() === "Rect" ||
          e.target.getLayer() === null;

        if (clickedOnStage) {
          setSelectedRegionIndex(null);
          setIsEditingVertices(false);
        }
      }
    } else if (step === "labeling") {
      const clickedOnStage =
        e.target === stage ||
        e.target.getClassName() === "Rect" ||
        e.target.getLayer() === null;

      if (clickedOnStage) {
        setSelectedRegionIndex(null);
        setIsEditingVertices(false);
        setCurrentLabel("");
        setCurrentIngredientSuggestions([]);
      }
    }
  };

  const handleDragMove = (
    e: any,
    regionIdx: number,
    pointIdx: number,
    pos: { x: number; y: number }
  ) => {
    // Convert display coordinates back to original coordinates
    const originalPos = {
      x: pos.x / scaleX,
      y: pos.y / scaleY,
    };

    setPolygons((prev) => {
      const updated = [...prev];
      if (updated[regionIdx]) {
        updated[regionIdx] = {
          ...updated[regionIdx],
          polygon: updated[regionIdx].polygon.map((p, idx) =>
            idx === pointIdx ? originalPos : p
          ),
        };
      }
      return updated;
    });
  };

  const handleDeleteRegion = () => {
    if (selectedRegionIndex !== null) {
      const colorToRemove = polygons[selectedRegionIndex].color;

      setPolygons((prev) =>
        prev.filter((_, idx) => idx !== selectedRegionIndex)
      );

      usedColors.delete(colorToRemove);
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
        });
      }
    }
  };

  const handleCompletePolygon = () => {
    if (currentRegion && currentRegion.points.length >= 3 && currentLabel) {
      const newRegion: Polygon = {
        id: generateRegionId(),
        polygon: currentRegion.points,
        color: currentRegion.color,
        label: currentLabel,
      };

      setPolygons((prev) => {
        // Check for duplicate regions by comparing points
        const isDuplicate = prev.some(
          (region) =>
            region.polygon.length === newRegion.polygon.length &&
            region.polygon.every(
              (p, idx) =>
                p.x === newRegion.polygon[idx].x &&
                p.y === newRegion.polygon[idx].y
            )
        );

        if (isDuplicate) {
          console.warn("Duplicate region detected, skipping");
          return prev;
        }

        return [...prev, newRegion];
      });

      // Automatically fetch nutrition facts for the labeled ingredient
      fetchNutritionFacts(currentLabel);

      setCurrentRegion(null);
      setCurrentLabel("");
      setIsDrawingMode(false);
      setCurrentIngredientSuggestions([]);
    }
  };

  const handleEdgeClick = (e: any, regionIdx: number) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    if (!pos) return;

    // Convert display coordinates to original coordinates
    const originalPos = {
      x: pos.x / scaleX,
      y: pos.y / scaleY,
    };

    const region = polygons[regionIdx];
    const points = region.polygon;
    let minDistance = Infinity;
    let insertIndex = -1;

    for (let i = 0; i < points.length; i++) {
      const nextIdx = (i + 1) % points.length;
      const p1 = points[i];
      const p2 = points[nextIdx];
      const distance = distToSegment(originalPos, p1, p2);
      if (distance < minDistance) {
        minDistance = distance;
        insertIndex = nextIdx;
      }
    }

    if (insertIndex !== -1) {
      setPolygons((prev) => {
        const updated = [...prev];
        const newPoints = [...updated[regionIdx].polygon];
        newPoints.splice(insertIndex, 0, originalPos);
        updated[regionIdx] = { ...updated[regionIdx], polygon: newPoints };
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
      Math.min(1, ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2)
    );
    const projection = {
      x: v.x + t * (w.x - v.x),
      y: v.y + t * (w.y - v.y),
    };
    return dist2(p, projection);
  };

  const dist2 = (v: { x: number; y: number }, w: { x: number; y: number }) => {
    return Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
  };

  const handleSubmitLabeledImage = async () => {
    try {
      if (!dishName || polygons.length === 0) {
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
        regions: polygons.map((r) => ({
          label: r.label,
          color: r.color,
          points: r.polygon,
        })),
      };

      // Send POST request to API
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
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

  // Function to fetch nutrition facts for an ingredient (keep as is)
  const fetchNutritionFacts = useCallback(
    async (ingredientName: string, imageBase64?: string) => {
      if (!ingredientName.trim()) return;

      const ingredientKey = ingredientName.toLowerCase().trim();

      // Check if we already have the nutrition facts
      if (nutritionFacts.has(ingredientKey)) return;

      // Use provided imageBase64 or fall back to state
      const base64ToUse = imageBase64 || base64Image;

      if (!base64ToUse) {
        console.warn('No base64 image available for nutrition estimation for:', ingredientName);
        return;
      }

      console.log('Fetching nutrition facts for:', ingredientName, 'with base64 length:', base64ToUse.length);

      // Add to loading set
      setLoadingNutrition((prev) => {
        const newSet = new Set(prev);
        newSet.add(ingredientKey);
        return newSet;
      });

      try {
        console.log("[DEBUG] Polygons list:", polygons);
        console.log("[DEBUG] Ingredient name being searched:", `"${ingredientName.trim().toLowerCase()}"`);

        polygons.forEach((p) => {
          console.log(
            "[DEBUG] Comparing polygon label:",
            `"${p.label.trim().toLowerCase()}" ↔ "${ingredientName.trim().toLowerCase()}"`
          );
        });

        const matchedPolygon = polygons.find(
          (p) => p.label.trim().toLowerCase() === ingredientName.trim().toLowerCase()
        );

        console.log("[DEBUG] matchedPolygon:", matchedPolygon);

        let areaRatio = 1.0;
        if (matchedPolygon && originalSize.width && originalSize.height) {
          const imageArea = originalSize.width * originalSize.height;
          const polygonArea = getPolygonArea(matchedPolygon.polygon);
          console.log("[DEBUG] Polygon area:", polygonArea);
          console.log("[DEBUG] Image area:", imageArea);
          areaRatio = polygonArea / imageArea;
          areaRatio = Math.min(Math.max(areaRatio, 0.05), 2.0); // clamp to avoid extremes
        }

        const response = await fetch(
          "/api/detections/estimate-nutrition-ingredient-mistral",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ingredient: ingredientName,
              base64Image: base64ToUse,
              areaRatio
            }),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Nutrition API error:', response.status, errorText);
          throw new Error(`Failed to fetch nutrition facts: ${response.status}`);
        }

        const data = await response.json();
        console.log('Nutrition API response for', ingredientName, ':', data);

        if (data.nutrition) {
          const nutrition = data.nutrition;

          const portionStr = nutrition?.portion ?? "100 g";
          const portionNum = parseFloat(portionStr.replace(/[^\d.]/g, "")); // "100 g" → 100

          const scaleFactor = matchedPolygon && portionNum > 0 ? areaRatio : 1.0;
          const finalPortion = Math.round(portionNum * scaleFactor);
          console.log("[DEBUG] 🔢 Base portionStr:", portionStr);
          console.log("[DEBUG] 📏 Parsed portionNum:", portionNum);
          console.log("[DEBUG] 🧮 AreaRatio:", areaRatio);
          console.log("[DEBUG] ✖️ ScaleFactor used:", scaleFactor);
          console.log("[DEBUG] ✅ Final portion:", finalPortion, "g");

          const parseGrams = (val: any) =>
            typeof val === "string" ? parseFloat(val.replace(/[^\d.]/g, "")) : Number(val);

          const base = nutrition.macros || {};

          const scaledMacros = {
            // calories: +((parseGrams(base.calories) ?? 0) * scaleFactor).toFixed(2),
            protein: +((parseGrams(base.protein) ?? 0) * scaleFactor).toFixed(2),
            carbs: +((parseGrams(base.carbs) ?? 0) * scaleFactor).toFixed(2),
            fat: +((parseGrams(base.fat) ?? 0) * scaleFactor).toFixed(2),
          };

          console.log("[DEBUG] 🔬 Scaled macros:", scaledMacros);

          const finalNutrition = {
            ingredient: nutrition.ingredient,
            portion: `${finalPortion} g`,
            macros: scaledMacros,
          };

          setNutritionFacts((prev) => {
            const newMap = new Map(prev);
            newMap.set(ingredientKey, finalNutrition);
            return newMap;
          });

          console.log("Scaled and saved nutrition for:", ingredientName);
        }
        
    
        else {
          console.warn('No nutrition data in response for:', ingredientName);
        }
      } catch (error) {
        console.error("Error fetching nutrition facts for", ingredientName, ":", error);
      } finally {
        // Remove from loading set
        setLoadingNutrition((prev) => {
          const newSet = new Set(prev);
          newSet.delete(ingredientKey);
          return newSet;
        });
      }
    },
    [nutritionFacts, base64Image]
  );

  // NEW: useEffect to fetch dynamic dish and ingredient lists
  useEffect(() => {
    const fetchDynamicLists = async () => {
      try {
        // Fetch Singapore Dishes
        const foodsResponse = await fetch("/api/foods");
        if (!foodsResponse.ok) {
          console.error("Failed to fetch Singapore dishes:", await foodsResponse.text());
          // Fallback to a predefined list if fetching fails
          setDynamicSingaporeDishes([
            "Ayam Panggang", "Ban Mian Dry", "Char Siew Pau", "Chicken Rice Steamed", "Duck Rice",
            "Fried Carrot Cake Black", "Fried Rice", "Kaya Toast", "Mala Dry Pot", "Plain Prata",
            "Satay", "Ayam Penyet", "Cereal Prawns", "Char Siew Rice", "Chendol", "Chilli Crab",
            "Economy Bee Hoon", "Fried Carrot Cake White", "Hainanese Curry Rice", "Laksa",
            "Nasi Lemak", "Prawn Noodles Soup", "Wanton Mee Dry", "Bak Chor Mee", "Char Kway Teow",
            "Char Siu Roasted Pork Rice", "Chicken Rice Roasted", "Congee", "Economy Rice",
            "Fried Hokkien Mee", "Har Gow", "Lor Mee", "Oyster Omelette", "Sambal Stingray",
            "Yong Tau Foo Soup",
          ]);
        } else {
          const data = await foodsResponse.json();
          setDynamicSingaporeDishes(data.foods);
        }

        // --- IMPORTANT ---
        // If you also want to dynamically load commonIngredients, you need to:
        // 1. Create a Firebase collection (e.g., "ingredients") with your common ingredients.
        // 2. Create an API route in app/api/ingredients/route.tsx (similar to app/api/foods/route.tsx).
        // 3. Uncomment and modify the following block to fetch from that new API route.

        
        const ingredientsResponse = await fetch("/api/ingredients");
        if (!ingredientsResponse.ok) {
          console.error("Failed to fetch common ingredients:", await ingredientsResponse.text());
          // Fallback to a predefined list if fetching fails
          setDynamicCommonIngredients([
            "Chicken", "Beef", "Pork", "Fish", "Shrimp", "Duck",
            "Tofu", "Egg", "Rice", "Noodles", "Bread", "Pasta",
            "Rice Flour", "Wheat Flour", "Tapioca Pearls", "Carrot",
            "Broccoli", "Spinach", "Onion", "Garlic", "Tomato",
            "Potato", "Bell Pepper", "Mushroom", "Cabbage", "Lettuce",
            "Cucumber", "Radish", "Apple", "Banana", "Orange",
            "Pandan Leaves", "Cheese", "Milk", "Yogurt", "Coconut Milk",
            "Soy Sauce", "Fish Sauce", "Sambal", "Chilli", "Curry Powder",
            "Palm Sugar", "Pepper", "Salt", "Sugar", "Oil", "Vinegar",
            "Herbs", "Spices",
          ]);
        } else {
          const data = await ingredientsResponse.json();
          setDynamicCommonIngredients(data.foods);
        }
        

      

      } catch (error) {
        console.error("Error fetching dynamic lists:", error);
        // Ensure fallbacks are set even if there's a general fetch error
        setDynamicSingaporeDishes([
            "Ayam Panggang", "Ban Mian Dry", "Char Siew Pau", "Chicken Rice Steamed", "Duck Rice",
            "Fried Carrot Cake Black", "Fried Rice", "Kaya Toast", "Mala Dry Pot", "Plain Prata",
            "Satay", "Ayam Penyet", "Cereal Prawns", "Char Siew Rice", "Chendol", "Chilli Crab",
            "Economy Bee Hoon", "Fried Carrot Cake White", "Hainanese Curry Rice", "Laksa",
            "Nasi Lemak", "Prawn Noodles Soup", "Wanton Mee Dry", "Bak Chor Mee", "Char Kway Teow",
            "Char Siu Roasted Pork Rice", "Chicken Rice Roasted", "Congee", "Economy Rice",
            "Fried Hokkien Mee", "Har Gow", "Lor Mee", "Oyster Omelette", "Sambal Stingray",
            "Yong Tau Foo Soup",
        ]);
        setDynamicCommonIngredients([
            "Chicken", "Beef", "Pork", "Fish", "Shrimp", "Duck",
            "Tofu", "Egg", "Rice", "Noodles", "Bread", "Pasta",
            "Rice Flour", "Wheat Flour", "Tapioca Pearls", "Carrot",
            "Broccoli", "Spinach", "Onion", "Garlic", "Tomato",
            "Potato", "Bell Pepper", "Mushroom", "Cabbage", "Lettuce",
            "Cucumber", "Radish", "Apple", "Banana", "Orange",
            "Pandan Leaves", "Cheese", "Milk", "Yogurt", "Coconut Milk",
            "Soy Sauce", "Fish Sauce", "Sambal", "Chilli", "Curry Powder",
            "Palm Sugar", "Pepper", "Salt", "Sugar", "Oil", "Vinegar",
            "Herbs", "Spices",
        ]);
      }
    };

    fetchDynamicLists();
  }, []); // Empty dependency array means this runs once on component mount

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
                  Let our AI help you analyze and label your dish.
                </p>
              </div>
              <div className="w-full border-2 border-dashed border-blue-300 rounded-2xl p-12 text-center hover:border-blue-400 transition-all duration-300 bg-gradient-to-br from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 group cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                    <svg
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
                  <div
                    className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-purple-600 rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  ></div>
                </div>
              </div>
              {processTime !== null && (
                <p className="text-sm text-gray-600">
                  Processing took {processTime.toFixed(2)} seconds.
                </p>
              )}
            </div>
          </div>
        );

      case "segmenting":
      case "labeling":
        return (
          <div className="flex flex-col items-center w-full max-w-4xl space-y-6 relative">
            {/* Dish Name Section */}
            <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100 relative z-40">
              {!dishNameConfirmed ? (
                <div className="flex flex-col gap-3 relative z-20">
                  <label className="text-base font-semibold text-gray-700 flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-blue-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    What's the name of this dish?
                  </label>
                  <div className="flex gap-3 items-start relative z-30 overflow-visible">
                    <Command className="flex-grow shadow-sm rounded-xl border border-gray-200 relative z-[9999]">
                      <CommandInput
                        placeholder="Find / Enter dish name..."
                        value={dishName}
                        onValueChange={(search) => {
                          setDishName(search);
                          if (search.trim()) {
                            // UPDATED: Use dynamicSingaporeDishes here
                            setCurrentDishSuggestions(
                              dynamicSingaporeDishes.filter((dish) =>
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
                      {dishName.trim() && currentDishSuggestions.length > 0 && (
                        <CommandList>
                          <CommandGroup>
                            {currentDishSuggestions.map((dish: string) => (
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
                      <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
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

            {/* Progress Steps (keep as is) */}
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
                <div
                  className={`w-16 h-1 rounded-full transition-all duration-300 ${
                    step === "labeling"
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "bg-gray-200"
                  }`}
                ></div>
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
  <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100 relative z-20"> {/* Add relative z-20 */}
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
                      {currentRegion && currentRegion.points.length >= 3 && (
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
                            <Command className="flex-grow shadow-sm rounded-xl border border-gray-200 relative z-[9999]">
                              <CommandInput
                                placeholder="Find / Enter ingredient..."
                                value={currentLabel}
                                onValueChange={(search) => {
                                  setCurrentLabel(search);
                                  if (search.trim()) {
                                    // UPDATED: Use dynamicCommonIngredients here
                                    setCurrentIngredientSuggestions(
                                      dynamicCommonIngredients.filter((ing) =>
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
                    {/* ... (Editing Vertices UI - keep as is) ... */}
                  </>
                ) : (
                  <>
                    {/* ... (Quick Guide and Segment/Edit/Delete Buttons - keep as is) ... */}
                    <div className="p-5 bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl w-full mb-4 border border-gray-200 ">
                      <h3 className="font-bold text-gray-800 mb-3 text-lg flex items-center gap-2">
                        <svg
                          className="w-6 h-6 text-blue-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Quick Guide
                      </h3>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600 flex items-start gap-2">
                          <span className="text-blue-600 font-bold">1.</span>
                          <span>
                            Click "New Segment" to draw around ingredients
                          </span>
                        </p>
                        <p className="text-sm text-gray-600 flex items-start gap-2">
                          <span className="text-purple-600 font-bold">2.</span>
                          <span>
                            Select regions and use "Edit Segment" to refine
                            shapes
                          </span>
                        </p>
                        <p className="text-sm text-gray-600 flex items-start gap-2">
                          <span className="text-green-600 font-bold">3.</span>
                          <span>
                            Click "Finish Segment" when ready to label
                          </span>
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
  <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100 relative z-20"> {/* Add relative z-20 */}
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
                          strokeWidth={2}
                          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                        />
                      </svg>
                    </div>
                    Labeling Mode
                  </h3>
                  <p className="text-base text-green-700">
                    Select regions and add ingredient names to complete your
                    dish analysis
                  </p>
                  {selectedRegionIndex !== null &&
                    polygons[selectedRegionIndex] && (
                      <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-full">
                        <span className="text-sm font-semibold text-green-800">
                          Editing: Ingredient #{selectedRegionIndex + 1}
                        </span>
                        {polygons[selectedRegionIndex].label && (
                          <span className="text-sm text-green-600">
                            • {polygons[selectedRegionIndex].label}
                          </span>
                        )}
                      </div>
                    )}
                </div>
                <div className="flex flex-col gap-4">
                  <div className="flex gap-3 items-stretch">
                    <Command className="flex-grow shadow-sm rounded-xl border border-gray-200 relative z-50">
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
                            // UPDATED: Use dynamicCommonIngredients here
                            setCurrentIngredientSuggestions(
                              dynamicCommonIngredients.filter((ing) =>
                                ing.toLowerCase().includes(search.toLowerCase())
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
                          setPolygons((prev) => {
                            const updated = [...prev];
                            updated[selectedRegionIndex].label = currentLabel;
                            return updated;
                          });

                          // Automatically fetch nutrition facts for the updated ingredient
                          setTimeout(() => {
                            fetchNutritionFacts(currentLabel);
                          }, 0);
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
                          : polygons[selectedRegionIndex]?.label ===
                            currentLabel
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
                      {selectedRegionIndex !== null &&
                      polygons[selectedRegionIndex]?.label === currentLabel
                        ? "Update"
                        : "Apply"}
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

            {/* Canvas (keep as is) */}
            <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-gray-100 to-gray-200 p-1">
              <div className="rounded-2xl overflow-hidden bg-white">
                {konvaImg && (
                  <Stage
                    width={width}
                    height={height}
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
                      if (
                        isDrawingMode ||
                        isEditingVertices ||
                        selectedRegionIndex !== null
                      ) {
                        e.evt?.preventDefault?.();
                      }
                    }}
                    ref={stageRef}
                    style={{
                      touchAction:
                        isDrawingMode ||
                        isEditingVertices ||
                        selectedRegionIndex !== null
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
                  >
                    {/* Base image layer */}
                    <Layer>
                      <KonvaImage
                        image={konvaImg}
                        width={width}
                        height={height}
                        listening={false}
                      />
                    </Layer>

                    {/* Polygon shapes layer - render non-selected first */}
                    <Layer listening={!isDrawingMode}>
                      {polygons.map(
                        (region, regionIdx) =>
                          selectedRegionIndex !== regionIdx && (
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
                              scaleX={scaleX}
                              scaleY={scaleY}
                            />
                          )
                      )}
                    </Layer>

                    {/* Selected polygon layer - render on top */}
                    <Layer listening={!isDrawingMode}>
                      {selectedRegionIndex !== null &&
                        polygons[selectedRegionIndex] && (
                          <Region
                            key={`selected-${polygons[selectedRegionIndex].id}`}
                            region={polygons[selectedRegionIndex]}
                            regionIdx={selectedRegionIndex}
                            selectedRegionIndex={selectedRegionIndex}
                            handleDragMove={handleDragMove}
                            setSelectedRegionIndex={setSelectedRegionIndex}
                            getPolygonCenter={getPolygonCenter}
                            isEditingVertices={isEditingVertices}
                            handleEdgeClick={handleEdgeClick}
                            isDrawingMode={isDrawingMode}
                            scaleX={scaleX}
                            scaleY={scaleY}
                          />
                        )}
                    </Layer>

                    {/* Drawing mode overlay layer */}
                    <Layer>
                      {isDrawingMode && (
                        <Rect
                          width={width}
                          height={height}
                          fill="transparent"
                          onClick={handleStageClick}
                          onTap={handleStageClick}
                          listening={isDrawingMode}
                        />
                      )}
                      {currentRegion && currentRegion.points.length > 0 && (
                        <>
                          <Line
                            points={currentRegion.points.flatMap((p) => [
                              p.x * scaleX,
                              p.y * scaleY,
                            ])}
                            stroke={currentRegion.color}
                            strokeWidth={3}
                            dash={[8, 4]}
                            listening={false}
                            perfectDrawEnabled={false}
                          />
                          {currentRegion.points.map((point, idx) => (
                            <Circle
                              key={`current-point-${idx}`}
                              x={point.x * scaleX}
                              y={point.y * scaleY}
                              radius={Math.max(
                                4,
                                Math.min(8, 6 / Math.min(scaleX, scaleY))
                              )}
                              fill="white"
                              stroke={currentRegion.color}
                              strokeWidth={2}
                              listening={false}
                              perfectDrawEnabled={false}
                            />
                          ))}
                        </>
                      )}
                    </Layer>
                  </Stage>
                )}
              </div>
            </div>

            {/* Ingredients List (keep as is) */}
            <div className="w-full bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100 ">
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
                      strokeWidth={2}
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2v2M4 7h16"
                    />
                  </svg>
                </div>
                Ingredients in {dishName || "this dish"}
              </h2>
              {polygons.length === 0 ? (
                <div className="p-8 bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl text-center border border-gray-200">
                  <svg
                    className="w-16 h-16 text-gray-300 mx-auto mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M4 7h16"
                    />
                  </svg>
                  <p className="text-gray-500 text-lg font-medium">
                    No ingredients found yet
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    Upload an image to get started with AI detection
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {polygons.map((region, idx) => {
                    const ingredientKey = region.label?.toLowerCase().trim();
                    const nutrition = ingredientKey
                      ? nutritionFacts.get(ingredientKey)
                      : null;
                    const isLoadingNutrition = ingredientKey
                      ? loadingNutrition.has(ingredientKey)
                      : false;

                    return (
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
                            <div className="space-y-3">
                              <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                {region.label}
                              </span>

                              {/* Nutritional Facts Section */}
                              {isLoadingNutrition ? (
                                <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                  <div className="flex items-center gap-2 text-blue-600">
                                    <svg
                                      className="w-4 h-4 animate-spin"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                      />
                                    </svg>
                                    <span className="text-sm font-medium">
                                      Loading nutrition facts...
                                    </span>
                                  </div>
                                </div>
                              ) : nutrition ? (
                                <div className="mt-3 p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-lg border border-emerald-200">
                                  <h4 className="font-semibold text-emerald-800 mb-2 flex items-center gap-2">
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                                      />
                                    </svg>
                                    Nutritional Facts
                                  </h4>
                                  <div className="text-sm text-emerald-700 space-y-1">
                                    <div className="font-medium text-emerald-800">
                                      Portion: {nutrition.portion}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-2">
                                      {/* <div className="bg-white/70 rounded px-2 py-1">
                                        <span className="font-medium">
                                          Calories:
                                        </span>{" "}
                                        {nutrition.macros.calories}kcal
                                      </div> */}
                                      <div className="bg-white/70 rounded px-2 py-1">
                                        <span className="font-medium">
                                          Protein:
                                        </span>{" "}
                                        {nutrition.macros.protein}g
                                      </div>
                                      <div className="bg-white/70 rounded px-2 py-1">
                                        <span className="font-medium">
                                          Carbs:
                                        </span>{" "}
                                        {nutrition.macros.carbs}g
                                      </div>
                                      <div className="bg-white/70 rounded px-2 py-1">
                                        <span className="font-medium">
                                          Fat:
                                        </span>{" "}
                                        {nutrition.macros.fat}g
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                region.label && (
                                  <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                                    <div className="flex items-center gap-2 text-orange-600">
                                      <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                      </svg>
                                      <span className="text-sm">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            fetchNutritionFacts(region.label);
                                          }}
                                          className="underline hover:text-orange-700"
                                        >
                                          Click to load nutrition facts
                                        </button>
                                      </span>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-medium">
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                              Unlabeled
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Total Nutritional Summary (keep as is) */}
              {polygons.length > 0 &&
                polygons.some(
                  (p) =>
                    p.label && nutritionFacts.has(p.label.toLowerCase().trim())
                ) && (
                  <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <h3 className="font-bold text-lg text-blue-800 mb-3 flex items-center gap-2">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2-2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                      Total Nutritional Summary for {dishName || "This Dish"}
                    </h3>
                    {(() => {
                      const totals = polygons.reduce(
                        (acc, polygon) => {
                          if (polygon.label) {
                            const nutrition = nutritionFacts.get(
                              polygon.label.toLowerCase().trim()
                            );
                            if (nutrition) {
                              // acc.calories += nutrition.macros.calories;
                              acc.protein += nutrition.macros.protein;
                              acc.carbs += nutrition.macros.carbs;
                              acc.fat += nutrition.macros.fat;
                            }
                          }
                          return acc;
                        },
                        { calories: 0, protein: 0, carbs: 0, fat: 0 }
                      );

                      return (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {/* <div className="bg-white/80 rounded-lg p-3 text-center border border-blue-200">
                            <div className="text-2xl font-bold text-blue-700">
                              {totals.calories.toFixed(0)}kcal
                            </div>
                            <div className="text-sm text-blue-600 font-medium">
                              Calories
                            </div>
                          </div> */}
                          <div className="bg-white/80 rounded-lg p-3 text-center border border-blue-200">
                            <div className="text-2xl font-bold text-green-700">
                              {totals.protein.toFixed(1)}g
                            </div>
                            <div className="text-sm text-green-600 font-medium">
                              Protein
                            </div>
                          </div>
                          <div className="bg-white/80 rounded-lg p-3 text-center border border-blue-200">
                            <div className="text-2xl font-bold text-amber-700">
                              {totals.carbs.toFixed(1)}g
                            </div>
                            <div className="text-sm text-amber-600 font-medium">
                              Carbs
                            </div>
                          </div>
                          <div className="bg-white/80 rounded-lg p-3 text-center border border-blue-200">
                            <div className="text-2xl font-bold text-red-700">
                              {totals.fat.toFixed(1)}g
                            </div>
                            <div className="text-sm text-red-600 font-medium">
                              Fat
                            </div>
                          </div>
                        </div>
                      );
                    })()}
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

  return (
    <main className="min-h-screen flex flex-col items-center justify-start p-6 bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100">
      <div className="mb-8 w-full max-w-4xl flex justify-between items-center">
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
          NutriAI
        </h1>
        <LogoutButton />
      </div>
      <div className="w-full max-w-4xl">{renderStepContent()}</div>
    </main>
  );
}