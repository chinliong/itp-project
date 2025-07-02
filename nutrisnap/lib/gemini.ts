const GEMINI_API =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

export async function detectFoodItemsFromImage(
  base64Image: string,
  apiKey: string
): Promise<string[]> {
  console.time("Gemini detection");

  const prompt = `
        List only the main food items that are visually distinct and meant to be eaten. 
        Ignore small items like sauces, garnishes, or background clutter. Respond with a concise, comma-separated list.
    `.trim();

  const response = await fetch(`${GEMINI_API}?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        topP: 0.7,
        maxOutputTokens: 512,
      },
    }),
  });

  const json = await response.json();

  if (json.error) {
    throw new Error(json.error.message || "Gemini API error");
  }

  const raw = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
  console.timeEnd("Gemini detection");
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
  console.time("Gemini macro estimation (from image)");

  const prompt = `
        You are a nutritionist AI. Given the following image of a meal, identify all distinct food items you can recognize.
        For each item, estimate:
        - Name
        - Portion size (e.g., 1 cup, 100g, 1 piece)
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
    `.trim();

  const response = await fetch(`${GEMINI_API}?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        topP: 0.9,
        maxOutputTokens: 1024,
      },
    }),
  });

  const json = await response.json();

  if (json.error) {
    throw new Error(json.error.message || "Gemini API error");
  }

  const content = json.candidates?.[0]?.content?.parts?.[0]?.text || "";

  console.timeEnd("Gemini macro estimation (from image)");
  console.log("Estimated macros:", content);

  try {
    const cleaned = content.replace(/```json\s*|```/gi, "").trim();

    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse Gemini response as JSON:", content);
    return [];
  }
}

export async function estimateNutritionForIngredient(
  ingredientName: string,
  apiKey: string,
  base64Image?: string
): Promise<any> {
  console.time(`Gemini nutrition estimation for ${ingredientName}`);

  let requestBody: any;

  if (base64Image) {
    const prompt = `
        You are a nutrition expert. Looking at this image, I need nutritional facts for the "${ingredientName}" that appears in the image. 
        Please estimate the portion size based on what you can see in the image compared to other items or typical serving contexts.
        
        Respond as a JSON object with this exact structure:
        {
          "ingredient": "${ingredientName}",
          "portion": "estimated portion size based on image context (e.g., 1 cup, 100g, 1 piece)",
          "macros": {
            "calories": number,
            "protein": number,
            "carbs": number,
            "fat": number
          }
        }

        Use the visual context from the image to estimate realistic portion sizes and provide accurate nutritional values for that portion. Respond only with the JSON object.
    `.trim();

    requestBody = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        topP: 0.8,
        maxOutputTokens: 512,
      },
    };
  } else {
    const prompt = `
        You are a nutrition expert. For the ingredient "${ingredientName}", provide nutritional facts for a typical serving size.
        
        Respond as a JSON object with this exact structure:
        {
          "ingredient": "${ingredientName}",
          "portion": "typical serving size description (e.g., 1 cup, 100g, 1 piece)",
          "macros": {
            "calories": number,
            "protein": number,
            "carbs": number,
            "fat": number
          }
        }

        Use realistic portion sizes and accurate nutritional values. Respond only with the JSON object.
    `.trim();

    requestBody = {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        topP: 0.8,
        maxOutputTokens: 512,
      },
    };
  }

  const response = await fetch(`${GEMINI_API}?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  const json = await response.json();

  if (json.error) {
    throw new Error(json.error.message || "Gemini API error");
  }

  const content = json.candidates?.[0]?.content?.parts?.[0]?.text || "";

  console.timeEnd(`Gemini nutrition estimation for ${ingredientName}`);
  console.log(`Nutrition for ${ingredientName}:`, content);

  try {
    const cleaned = content.replace(/```json\s*|```/gi, "").trim();

    return JSON.parse(cleaned);
  } catch (e) {
    console.error(
      `Failed to parse nutrition response for ${ingredientName}:`,
      content
    );
    return null;
  }
}
