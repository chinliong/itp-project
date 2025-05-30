// /app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { auth, adminDb, adminStorage } from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const cookie = req.headers.get("cookie") || "";
    const session = cookie
      .split(";")
      .find((c) => c.trim().startsWith("session="))
      ?.split("=")[1];

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = await auth.verifySessionCookie(session, true);
    const uid = decoded.uid;

    const { dishName, imageBase64, regions } = await req.json();

   const buffer = Buffer.from(imageBase64.split(",")[1], "base64");
const fileName = `${dishName}_${Date.now()}.jpg`;
const filePath = `images/${uid}/${fileName}`;
const file = adminStorage.bucket().file(filePath);
const metadata = {
  contentType: "image/jpeg",
  metadata: {
    firebaseStorageDownloadTokens: uuidv4(),
  },
};

await file.save(buffer, { metadata });

const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${process.env.FIREBASE_STORAGE_BUCKET}/o/${encodeURIComponent(
  filePath
)}?alt=media`;

    const uploadRef = adminDb.collection("uploads").doc(uid);
    const existing = await uploadRef.get();

    const newEntry = {
      dishName,
      imageUrl: publicUrl,
      regions,
      createdAt: new Date().toISOString(),
    };

    if (existing.exists) {
      await uploadRef.update({
        entries: [...(existing.data()?.entries || []), newEntry],
      });
    } else {
      await uploadRef.set({
        uid,
        entries: [newEntry],
      });
    }

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (err: any) {
    console.error("❌ Upload failed:", err);
    return NextResponse.json(
      { error: "Upload failed", details: err.message },
      { status: 500 }
    );
  }
}
