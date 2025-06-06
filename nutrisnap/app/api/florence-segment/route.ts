import { NextRequest, NextResponse } from 'next/server';
import { processFlorenceSegmentation } from '@/lib/florence';

export async function POST(req: NextRequest) {
  try {
    const { assetId, items } = await req.json();

    if (!assetId || !Array.isArray(items)) {
      return NextResponse.json({ error: 'Missing assetId or items' }, { status: 400 });
    }

    // Start timing
    const startTime = Date.now();

    const polygons = await processFlorenceSegmentation(assetId, items);

    // End timing
    const endTime = Date.now();
    const durationMs = endTime - startTime;
    console.log(`[Florence Segment] processed in ${durationMs}ms for assetId=${assetId}`);

    return NextResponse.json({ polygons });
  } catch (err) {
    console.error('[Florence Segment Route Error]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
