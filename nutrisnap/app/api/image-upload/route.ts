import { NextRequest, NextResponse } from 'next/server';
import { registerAndUploadImage } from '@/lib/uploadAsset';

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json({ error: 'Missing image' }, { status: 400 });
    }

    const assetId = await registerAndUploadImage(image);
    return NextResponse.json({ assetId });
  } catch (err) {
    console.error('[Upload Image Route Error]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
