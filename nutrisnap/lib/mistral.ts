const MISTRAL_API = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "mistralai/mistral-small-3.1-24b-instruct-2503";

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

export async function estimateNutritionForIngredient(
  ingredientName: string,
  apiKey: string,
  base64Image?: string
): Promise<any> {
  console.time(`Mistral nutrition estimation for ${ingredientName}`);

  let prompt: string;
  
  if (base64Image) {
    const htmlImage = `<img src="data:image/jpeg;base64,${base64Image}" />`;
    prompt = `
        You are a nutrition expert. Looking at this image, I need nutritional facts for the "${ingredientName}" that appears in the image. 
        Please estimate the portion size based on what you can see in the image compared to other items or typical serving contexts.
        
        ${htmlImage}
        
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
  } else {
    prompt = `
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
  }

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
