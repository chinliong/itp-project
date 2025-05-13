import { NextRequest, NextResponse } from "next/server";

const publicPages = ["/login", "/register"];

export function middleware(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const isPublicPage = publicPages.includes(req.nextUrl.pathname);

  // If user is visiting a public page and already logged in → redirect to /scan
  if (isPublicPage && token) {
    return NextResponse.redirect(new URL("/scan", req.url));
  }

  // If user is visiting a protected page and not logged in → redirect to /login
  if (!isPublicPage && !token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

// Apply to all routes
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
