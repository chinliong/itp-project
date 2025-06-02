import decompress from 'decompress';
import simplify from 'simplify-js';
import pLimit from 'p-limit';

const FLORENCE_URL = 'https://ai.api.nvidia.com/v1/vlm/microsoft/florence-2';
const ASSETS_URL = 'https://api.nvcf.nvidia.com/v2/nvcf/assets';
const API_KEY = process.env.NIM_KEY;

export async function processFlorenceSegmentation(base64: string, items: string[]) {
  if (!base64 || !Array.isArray(items) || !API_KEY) {
    throw new Error('Missing image, food items or API key');
  }

  console.time("Total processFlorenceSegmentation");

  const imageBuffer = Buffer.from(base64, 'base64');

  // Register asset
  console.time("Register asset");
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
  console.timeEnd("Register asset");

  const uploadUrl = assetMetaJson.uploadUrl;
  const assetId = assetMetaJson.assetId;

  // Upload image data
  console.time("Upload image");
  await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'x-amz-meta-nvcf-asset-description': 'Uploaded for segmentation',
      'content-type': 'image/jpeg',
    },
    body: imageBuffer,
  });
  console.timeEnd("Upload image");

  const allPolygons: any[] = [];
  const limit = pLimit(3); // Limit to 3 concurrent segmentations

  const tasks = items.map((item) => limit(async () => {
    console.time(`Segment ${item}`);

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

    let polys = [];
    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      const data = await response.json();
      polys = data.choices?.[0]?.message?.entities?.polygons || [];
    } else if (contentType?.includes('application/zip')) {
      const zipBuffer = Buffer.from(await response.arrayBuffer());
      const files = await decompress(zipBuffer);
      const jsonFile = files.find(f => f.path.endsWith('.response'));
      if (!jsonFile) return;
      const parsed = JSON.parse(jsonFile.data.toString());
      polys = parsed.choices?.[0]?.message?.entities?.polygons || [];
    } else {
      console.warn(`Unexpected response content type for ${item}`);
      return;
    }

    for (const group of polys) {
      for (const flat of group) {
        const rawPoints = [];
        for (let i = 0; i < flat.length; i += 2) {
          rawPoints.push({ x: flat[i], y: flat[i + 1] });
        }

        const simplified = flat.length > 30 ? simplify(rawPoints, 15, false) : rawPoints;
        allPolygons.push({ label: item, polygon: simplified });
      }
    }

    console.timeEnd(`Segment ${item}`);
  }));

  await Promise.all(tasks);

  console.timeEnd("Total processFlorenceSegmentation");
  return allPolygons;
}
