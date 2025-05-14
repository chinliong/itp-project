// app/api/sessionLogin/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth as adminAuth } from "@/lib/firebaseAdmin";
import { serialize } from "cookie";

const FIVE_DAYS = 60 * 60 * 24 * 5 * 1000;

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();        // ID token from client
    const sessionCookie = await adminAuth.createSessionCookie(token, {
      expiresIn: FIVE_DAYS,
    });

    const cookie = serialize("session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "strict",
      maxAge: FIVE_DAYS / 1000,
    });

    return new NextResponse("OK", {
      status: 200,
      headers: { "Set-Cookie": cookie },
    });
  } catch (err: any) {
    console.error("Session login error:", err);
    return new NextResponse("Failed to create session", { status: 500 });
  }
}
