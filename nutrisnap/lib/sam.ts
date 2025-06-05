const SAM2_URL = "https://ai.api.nvidia.com/v1/cv/meta/sam2";

interface Sam2Options {
  assetId: string;
  items: string[]; // e.g. ["rice", "egg", "cucumber"]
  apiKey: string;
}

export async function callSAM2({ assetId, items, apiKey }: Sam2Options): Promise<Response> {
  const prompt = items.join(",");

  const payload = {
    model: "meta/sam2-hiera-large",
    add_objects: true,
    mask_output: true,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "media_url",
            media_url: {
              url: `data:image/jpeg;asset_id,${assetId}`
            }
          },
          {
            type: "text",
            object_id: 1,
            text: prompt
          }
        ]
      }
    ]
  };

  const headers = {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "Authorization": `Bearer ${apiKey}`,
    "NVCF-INPUT-ASSET-REFERENCES": assetId
  };

  const response = await fetch(SAM2_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload)
  });

  return response;
}
