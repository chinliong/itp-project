import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const base64 = body.image;

        if (!base64) {
        return new Response(JSON.stringify({ error: "Missing image base64" }), { status: 400 });
        }

        const htmlImage = `<img src="data:image/jpeg;base64,${base64}" />`;
        const prompt = `
        List only the food items you can clearly see in this image.
        Respond only with a comma-separated list of visible food items.
        Do not include any explanations.
        ${htmlImage}
        `;

        const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.NIM_KEY}`,
            "Accept": "application/json"
        },
        body: JSON.stringify({
            model: "mistralai/mistral-small-3.1-24b-instruct-2503",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 512,
            temperature: 0.2,
            top_p: 0.7,
            stream: false
        })
        });

        const json = await res.json();
        const raw = json.choices?.[0]?.message?.content || "";
        const items = raw.split(',').map((i: string) => i.trim().toLowerCase()).filter(Boolean);

        return Response.json({ items });
    }   
    catch (err) {
        console.error("API Error:", err);
        return new Response(JSON.stringify({ error: "Something went wrong." }), { status: 500 });
    }
}
