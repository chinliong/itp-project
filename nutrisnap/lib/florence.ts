import decompress from 'decompress';

const FLORENCE_URL = 'https://ai.api.nvidia.com/v1/vlm/microsoft/florence-2';
const ASSETS_URL = 'https://api.nvcf.nvidia.com/v2/nvcf/assets';
const API_KEY = process.env.NIM_KEY;

if (!API_KEY) {
  throw new Error('Missing NIM_KEY in environment');
}

export async function uploadImageToFlorence(base64: string): Promise<string> {
  const buffer = Buffer.from(base64, 'base64');

  // Step 1: Register asset
  const metaRes = await fetch(ASSETS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      contentType: 'image/jpeg',
      description: 'Uploaded from frontend for segmentation',
    }),
  });

  const { uploadUrl, assetId } = await metaRes.json();

  // Step 2: Upload image blob
  await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'x-amz-meta-nvcf-asset-description': 'Uploaded from frontend for segmentation',
      'content-type': 'image/jpeg',
    },
    body: buffer,
  });

  return assetId;
}

export async function segmentFoodItems(assetId: string, items: string[]) {
  const segmentItem = async (item: string) => {
    const content = `<REFERRING_EXPRESSION_SEGMENTATION>${item}<img src="data:image/jpeg;asset_id,${assetId}" />`;

    const res = await fetch(FLORENCE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'NVCF-INPUT-ASSET-REFERENCES': assetId,
        'NVCF-FUNCTION-ASSET-IDS': assetId,
      },
      body: JSON.stringify({ messages: [{ role: 'user', content }] }),
    });

    const type = res.headers.get('content-type') || '';
    let json;

    if (type.includes('application/json')) {
      json = await res.json();
    } else if (type.includes('application/zip')) {
      const zipBuffer = Buffer.from(await res.arrayBuffer());
      const files = await decompress(zipBuffer);
      const jsonFile = files.find(f => f.path.endsWith('.response'));
      if (!jsonFile) return [];
      json = JSON.parse(jsonFile.data.toString());
    } else {
      return [];
    }

    const polys = json?.choices?.[0]?.message?.entities?.polygons || [];
    const parsed = [];

    for (const group of polys) {
      for (const flat of group) {
        const polygon = [];
        for (let i = 0; i < flat.length; i += 2) {
          polygon.push({ x: flat[i], y: flat[i + 1] });
        }
        parsed.push({ label: item, polygon });
      }
    }

    return parsed;
  };

  const allPolygonsArrays = await Promise.all(items.map(segmentItem));
  return allPolygonsArrays.flat();
}
