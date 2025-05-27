import { NextRequest, NextResponse } from 'next/server';
import decompress from 'decompress' ;

const FLORENCE_URL = 'https://ai.api.nvidia.com/v1/vlm/microsoft/florence-2';
const ASSETS_URL = 'https://api.nvcf.nvidia.com/v2/nvcf/assets';
const API_KEY = process.env.NIM_KEY;

export async function POST(req: NextRequest) {
  try {
    const { image, items } = await req.json();
    if (!image || !Array.isArray(items) || !API_KEY) {
      return NextResponse.json({ error: 'Missing image, food items or API key' }, { status: 400 });
    }

    const imageBuffer = Buffer.from(image, 'base64');

    // Step 1: Register asset
    const assetMeta = await fetch(ASSETS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        contentType: 'image/jpeg',
        description: 'Uploaded for segmentation',
      }),
    });

    const assetMetaJson = await assetMeta.json();
    const uploadUrl = assetMetaJson.uploadUrl;
    const assetId = assetMetaJson.assetId;

    // Step 2: Upload image data
    await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'x-amz-meta-nvcf-asset-description': 'Uploaded for segmentation',
        'content-type': 'image/jpeg',
      },
      body: imageBuffer,
    });

    const allPolygons: any[] = [];

    // Step 3: Segment each item using Florence-2
    for (const item of items) {
      const content = `<REFERRING_EXPRESSION_SEGMENTATION>${item}<img src="data:image/jpeg;asset_id,${assetId}" />`;

      const response = await fetch(FLORENCE_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'NVCF-INPUT-ASSET-REFERENCES': assetId,
          'NVCF-FUNCTION-ASSET-IDS': assetId,
        },
        body: JSON.stringify({
          messages: [
            { role: 'user', content },
          ],
        }),
      });

      const contentType = response.headers.get('content-type');

      if (contentType?.includes('application/json')) {
        const data = await response.json();
        const polys = data.choices?.[0]?.message?.entities?.polygons || [];
        for (const group of polys) {
          for (const flat of group) {
            const polygon = [];
            for (let i = 0; i < flat.length; i += 2) {
              polygon.push({ x: flat[i], y: flat[i + 1] });
            }
            allPolygons.push({ label: item, polygon });
          }
        }
      } else if (contentType?.includes('application/zip')) {
        const zipBuffer = Buffer.from(await response.arrayBuffer());
        const files = await decompress(zipBuffer);
        const jsonFile = files.find(f => f.path.endsWith('.response'));
        if (!jsonFile) continue;
        const parsed = JSON.parse(jsonFile.data.toString());
        const polys = parsed.choices?.[0]?.message?.entities?.polygons || [];
        for (const group of polys) {
          for (const flat of group) {
            const polygon = [];
            for (let i = 0; i < flat.length; i += 2) {
              polygon.push({ x: flat[i], y: flat[i + 1] });
            }
            allPolygons.push({ label: item, polygon });
          }
        }
      } else {
        console.warn('Unexpected response content type');
      }
    }

    return NextResponse.json({ polygons: allPolygons });
  } catch (err) {
    console.error('[Florence-Detect] Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
