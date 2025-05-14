// app/api/login/route.ts
import { auth as clientAuth } from "@/lib/firebase";
import { auth as adminAuth } from "@/lib/firebaseAdmin";
import { signInWithEmailAndPassword } from "firebase/auth";
import { serialize } from "cookie";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    // 1. Sign in user via client SDK
    const userCredential = await signInWithEmailAndPassword(
      clientAuth,
      email,
      password
    );
    const user = userCredential.user;

    // 2. Get ID token
    const idToken = await user.getIdToken();

    // 3. Create session cookie with admin SDK
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn,
    });

    // 4. Set cookie using standard Response
    const cookie = serialize("session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "strict",
      maxAge: expiresIn / 1000,
    });

    return new Response("OK", {
      status: 200,
      headers: {
        "Set-Cookie": cookie,
      },
    });
  } catch (err: any) {
    console.error("🔥 Login API Error:", err.message, err.stack);
    return new Response("Login failed", { status: 500 });
  }
}
