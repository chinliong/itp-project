import { NextRequest } from "next/server";
import { estimateNutritionForIngredient } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { ingredient, base64Image } = await req.json();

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Gemini API key missing in env" }),
        { status: 500 }
      );
    }

    const nutrition = await estimateNutritionForIngredient(
      ingredient,
      apiKey,
      base64Image
    );
    return Response.json({ nutrition });
  } catch (err) {
    console.error("Gemini Nutrition API Error:", err);
    return new Response(JSON.stringify({ error: "Something went wrong." }), {
      status: 500,
    });
  }
}
