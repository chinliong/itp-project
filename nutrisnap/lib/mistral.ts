const MISTRAL_API = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MODEL = 'mistralai/mistral-small-3.1-24b-instruct-2503';

export async function detectFoodItemsFromImage(base64Image: string, apiKey: string): Promise<string[]> {
    console.time("Mistral detection");

    const htmlImage = `<img src="data:image/jpeg;base64,${base64Image}" />`;

    const prompt = `
        List the top 3 most visually prominent food items in this image.
        Respond only with a comma-separated list.
        Do not include any explanations.
        ${htmlImage}
        `.trim();

    const response = await fetch(MISTRAL_API, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            model: MODEL,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 512,
            temperature: 0.2,
            top_p: 0.7,
            stream: false
        })
    });

    const json = await response.json();

    const raw = json.choices?.[0]?.message?.content || '';
    console.timeEnd("Mistral detection");
    console.log("Detected items:", raw);

    return raw
        .split(',')
        .map((i: string) => i.trim().toLowerCase())
        .filter(Boolean);
}
