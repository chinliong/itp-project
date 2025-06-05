import { NextRequest } from 'next/server';
import { callSAM2 } from '@/lib/sam';

export async function POST(req: NextRequest) {
  try {
    const { assetId, items } = await req.json();

    if (!assetId || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing assetId or items[]' }), { status: 400 });
    }

    const apiKey = process.env.NIM_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key missing in env' }), { status: 500 });
    }

    const samResponse = await callSAM2({ assetId, items, apiKey });
    const contentType = samResponse.headers.get('Content-Type') || '';

    if (contentType.includes('application/zip')) {
      const buffer = await samResponse.arrayBuffer();
      return new Response(Buffer.from(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename="sam2_output.zip"'
        }
      });
    } else {
      const errorJson = await samResponse.json();
      return new Response(JSON.stringify({ error: 'SAM2 returned non-zip', details: errorJson }), { status: 400 });
    }
  } catch (err) {
    console.error('SAM2 Route Error:', err);
    return new Response(JSON.stringify({ error: 'Unexpected server error' }), { status: 500 });
  }
}
