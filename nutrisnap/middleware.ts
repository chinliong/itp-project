import { NextRequest, NextResponse } from "next/server";

const publicPages = ["/login", "/register"];

export function middleware(req: NextRequest) {
  const session = req.cookies.get("session")?.value;
  const isPublicPage = publicPages.includes(req.nextUrl.pathname);

  // If user is on a public page but already has a session → redirect to /scan
  if (isPublicPage && session) {
    return NextResponse.redirect(new URL("/scan", req.url));
  }

  // If user is visiting a protected page and not logged in → redirect to /login
  if (!isPublicPage && !session) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|manifest.json).*)"],
};
