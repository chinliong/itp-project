import { NextRequest } from 'next/server';
import { estimateMacrosFromImage } from '@/lib/gemini';

export async function POST(req: NextRequest) {
    try {
        const { image } = await req.json();

        if (!image) {
            return new Response(JSON.stringify({ error: 'Missing image base64' }), { status: 400 });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'Gemini API key missing in env' }), { status: 500 });
        }
        
        const results = await estimateMacrosFromImage(image, apiKey);
        return Response.json({ items: results });

    } catch (err) {
        console.error('Gemini API Error:', err);
        return new Response(JSON.stringify({ error: 'Something went wrong.' }), { status: 500 });
    }
}