const MISTRAL_API = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "mistralai/mistral-small-3.1-24b-instruct-2503";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase"; // adjust path as needed

export async function detectFoodItemsFromImage(
  base64Image: string,
  apiKey: string
): Promise<string[]> {
  console.time("Mistral detection");

  const htmlImage = `<img src="data:image/jpeg;base64,${base64Image}" />`;

  const prompt = `
        List all visually prominent and distinct food items in this image. Focus only on main components meant to be eaten, and ignore small decorations, garnishes, or background elements. Respond only with a comma-separated list. Do not include any explanations.
        ${htmlImage}
        `.trim();

  const response = await fetch(MISTRAL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 512,
      temperature: 0.2,
      top_p: 0.7,
      stream: false,
    }),
  });

  const json = await response.json();

  const raw = json.choices?.[0]?.message?.content || "";
  console.timeEnd("Mistral detection");
  console.log("Detected items:", raw);

  return raw
    .split(",")
    .map((i: string) => i.trim().toLowerCase())
    .filter(Boolean);
}

export async function estimateMacrosFromImage(
  base64Image: string,
  apiKey: string
): Promise<any[]> {
  console.time("Mistral macro estimation (from image)");

  const htmlImage = `<img src="data:image/jpeg;base64,${base64Image}" />`;

  const prompt = `
        You are a nutritionist AI. Given the following image of a meal, identify all distinct food items you can recognize.
        For each item, estimate:
        - Name
        - Portion size specifically in grams (e.g., '100g')
        - Calories
        - Protein (grams)
        - Carbohydrates (grams)
        - Fat (grams)

        Respond as a JSON array with this structure:
        [
          {
            "item": "name",
            "portion": "amount",
            "macros": {
              "calories": number,
              "protein": number,
              "carbs": number,
              "fat": number
            }
          }
        ]

        Respond only with the JSON array.
        ${htmlImage}
    `.trim();

  const response = await fetch(MISTRAL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1024,
      temperature: 0.4,
      top_p: 0.9,
      stream: false,
    }),
  });

  const json = await response.json();
  const content = json.choices?.[0]?.message?.content || "";

  console.timeEnd("Mistral macro estimation (from image)");
  console.log("Estimated macros:", content);

  try {
    const cleaned = content.replace(/```json\s*|```/gi, "").trim();

    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse Mistral response as JSON:", content);
    return [];
  }
}

function parseGrams(value: string): number {
  if (!value || typeof value !== "string") return 0;
  const num = parseFloat(value.replace(/[^\d.]/g, ""));
  return isNaN(num) ? 0 : num;
}


export async function getMacrosFromDB(ingredientName: string): Promise<any | null> {
  const normalized = ingredientName.trim();
  console.log("[FIRESTORE LOOKUP] Ingredient key:", normalized);

  const docRef = doc(db, "ingredients", normalized);
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    console.warn("[FIRESTORE] No matching doc found → fallback to VLM:", normalized);
    return null;
  }

  console.log("[FIRESTORE] Match found for:", normalized);

  const data = snap.data();
  return {
    ingredient: data.name,
    portion: data.per_serving,
    macros: {
      protein: parseGrams(data.nutrients.protein_g),
      carbs: parseGrams(data.nutrients.carbohydrate_g),
      fat: parseGrams(data.nutrients.total_fat_g),
    }
  };
}

export async function estimateNutritionForIngredient(
  ingredientName: string,
  apiKey: string,
  base64Image: string,
  areaRatio: number // NEW PARAM
): Promise<any> {
  console.time(`Mistral nutrition estimation for ${ingredientName}`);

  const htmlImage = `<img src="data:image/jpeg;base64,${base64Image}" />`;
  const areaPercent = Math.round((areaRatio ?? 1.0) * 100); // fallback to 100% if missing

  const prompt = `
You are a nutrition expert. Looking at this image, I need nutritional facts for the "${ingredientName}" that appears in the image.

This ingredient occupies approximately ${areaPercent}% of the image. Based on this visual area context, estimate:
- Portion size in grams
- Calories
- Protein (g)
- Carbs (g)
- Fat (g)

Use common real-world serving size references, and scale portion based on visible size.

${htmlImage}

Respond as a JSON object with this structure:
{
  "ingredient": "${ingredientName}",
  "portion": "estimated portion size in grams (e.g., '80g')",
  "macros": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  }
}
Respond only with the JSON object.
  `.trim();

  const response = await fetch(MISTRAL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 512,
      temperature: 0.3,
      top_p: 0.8,
      stream: false,
    }),
  });

  const json = await response.json();

  if (json.error) {
    throw new Error(json.error.message || "Mistral API error");
  }

  const content = json.choices?.[0]?.message?.content || "";

  console.timeEnd(`Mistral nutrition estimation for ${ingredientName}`);
  console.log(`Nutrition for ${ingredientName}:`, content);

  try {
    const cleaned = content.replace(/```json\s*|```/gi, "").trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error(
      `Failed to parse nutrition response for ${ingredientName}:`,
      content
    );
    throw new Error(`Invalid nutrition data format for ${ingredientName}`);
  }
}
