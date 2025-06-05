import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = req.cookies.get("session")?.value;

  // mark "/" as public so we can redirect it when already logged in
  const publicPaths = ["/", "/login", "/register"];
  const protectedPath = "/mistral-upload";

  // 1. If visiting any public path with a session → go to /konvatest
  if (publicPaths.includes(pathname) && session) {
    return NextResponse.redirect(new URL("/mistral-upload", req.url));
  }

  // 2. If visiting /konvatest without a session → go to /login
  if (pathname === protectedPath && !session) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // 3. All other routes proceed as normal
  return NextResponse.next();
}

export const config = {
  matcher: [
    // runs on all non-_next, non-API, non-static routes
    "/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|api).*)",
  ],
};
