import { serialize } from "cookie";

export async function POST() {
  const cookie = serialize("session", "", {
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // Only secure in production
    path: "/",
    sameSite: "strict",
  });

  return new Response("Logged out", {
    status: 200,
    headers: {
      "Set-Cookie": cookie,
    },
  });
}
