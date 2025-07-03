const ASSETS_URL = 'https://api.nvcf.nvidia.com/v2/nvcf/assets';
const API_KEY = process.env.NIM_KEY;

if (!API_KEY) throw new Error('Missing NIM_KEY in environment');

export async function registerAndUploadImage(base64: string): Promise<string> {
  if (!base64) throw new Error('Missing image');

  const imageBuffer = Buffer.from(base64, 'base64');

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

  await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'x-amz-meta-nvcf-asset-description': 'Uploaded for segmentation',
      'content-type': 'image/jpeg',
    },
    body: imageBuffer,
  });

  return assetId;
}