// api/sessionLogin/route.ts (API route)
import { auth } from "@/lib/firebaseAdmin";
import { serialize } from "cookie";

export async function POST(req: Request) {
  try {
    const { idToken } = await req.json();

    if (!idToken) return new Response("Missing ID token", { status: 400 });

    const expiresIn = 60 * 60 * 24 * 5 * 1000;
    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn,
    });

    const cookie = serialize("session", sessionCookie, {
      maxAge: expiresIn / 1000,
      httpOnly: true,
      secure: true,
      path: "/",
      sameSite: "strict",
    });

    return new Response("OK", {
      status: 200,
      headers: {
        "Set-Cookie": cookie,
      },
    });
  } catch (err: any) {
    console.error("🔥 Session error:", err.message, err.stack);
    return new Response("Failed to create session", { status: 500 });
  }
}