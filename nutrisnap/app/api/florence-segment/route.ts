import { NextRequest, NextResponse } from 'next/server';
import { processFlorenceSegmentation } from '@/lib/florence';

export async function POST(req: NextRequest) {
  try {
    const { image, items } = await req.json();

    if (!image || !Array.isArray(items)) {
      return NextResponse.json({ error: 'Missing image or items' }, { status: 400 });
    }

    const polygons = await processFlorenceSegmentation(image, items);
    return NextResponse.json({ polygons });
  } catch (err) {
    console.error('[Florence Route Error]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
