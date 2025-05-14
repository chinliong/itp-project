// app/api/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth as adminAuth, db as adminDb } from "@/lib/firebaseAdmin"; 
import { z } from "zod";

// 1. Define and reuse your same Zod schema
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(3).max(20),
});

export async function POST(req: NextRequest) {
  try {
    // 2. Parse & validate input
    const body = await req.json();
    const { email, password, username } = schema.parse(body);

    // 3. Create user with Firebase Admin SDK
    const userRecord = await adminAuth.createUser({
      email,
      password,
    });

    // 4. Add user profile in Firestore (Admin)
    await adminDb
      .collection("users")
      .doc(userRecord.uid)
      .set({
        email,
        username,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    // 5. Respond success
    return NextResponse.json(
      { message: "User registered successfully" },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Register API Error:", err);
    // Zod validation error
    if (err.name === "ZodError") {
      return NextResponse.json(
        { error: err.errors.map((e: any) => e.message).join("; ") },
        { status: 400 }
      );
    }
    // Firebase Admin error
    return NextResponse.json(
      { error: err.message || "Internal error" },
      { status: 500 }
    );
  }
}
