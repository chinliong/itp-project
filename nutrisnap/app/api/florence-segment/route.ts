import { NextRequest, NextResponse } from 'next/server';
import { uploadImageToFlorence, segmentFoodItems } from '@/lib/florence';

export async function POST(req: NextRequest) {
  try {
    const { image, items } = await req.json();

    if (!image || !Array.isArray(items)) {
      return NextResponse.json({ error: 'Missing image or items' }, { status: 400 });
    }

    const assetId = await uploadImageToFlorence(image);
    const polygons = await segmentFoodItems(assetId, items);

    return NextResponse.json({ polygons });
  } catch (err) {
    console.error('[Florence API Error]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
