import { NextRequest } from "next/server";
import { estimateNutritionForIngredient , getMacrosFromDB} from "@/lib/mistral";

export async function POST(req: NextRequest) {
  try {
    const { ingredient, base64Image, areaRatio = 1.0 } = await req.json(); // ✅ FIXED

    if (!ingredient) {
      return new Response(
        JSON.stringify({ error: "Missing ingredient name" }),
        { status: 400 }
      );
    }

    if (!base64Image) {
      return new Response(JSON.stringify({ error: "Missing base64Image" }), {
        status: 400,
      });
    }

    const apiKey = process.env.NIM_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Mistral API key missing in env" }),
        { status: 500 }
      );
    }

    const dbNutrition = await getMacrosFromDB(ingredient);
    if (dbNutrition) {
      console.log("[DB HIT]:", ingredient);
      return Response.json({ nutrition: dbNutrition, source: "db" });
    } else {
      console.log("[VLM FALLBACK]:", ingredient);
    }

    // Step 2: Fall back to Mistral
    const nutrition = await estimateNutritionForIngredient(
      ingredient,
      apiKey,
      base64Image,
      areaRatio
    );
    return Response.json({ nutrition });


  } catch (err) {
    console.error("Mistral Nutrition API Error:", err);
    return new Response(JSON.stringify({ error: "Something went wrong." }), {
      status: 500,
    });
  }
}
