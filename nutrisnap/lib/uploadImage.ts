import { adminStorage } from "@/lib/firebaseAdmin";
import { v4 as uuidv4 } from "uuid";

export async function uploadBase64Image(base64: string, fileName: string) {
  const buffer = Buffer.from(base64.split(",")[1], "base64");
  const file = adminStorage.bucket().file(`images/${fileName}`);
  const metadata = {
    contentType: "image/jpeg",
    metadata: {
      firebaseStorageDownloadTokens: uuidv4(),
    },
  };

  await file.save(buffer, { metadata });

  return `https://firebasestorage.googleapis.com/v0/b/nutrisnap-da3a3.appspot.com/o/${encodeURIComponent(`images/${fileName}`)}?alt=media`;
}
