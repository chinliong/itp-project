// import { NextRequest, NextResponse } from "next/server";

// // All public pages that don't require login
// const publicPages = ["/", "/login", "/register", "/konvatest"];

// export function middleware(req: NextRequest) {
//   const session = req.cookies.get("session")?.value;
//   const isPublicPage = publicPages.includes(req.nextUrl.pathname);

//   // ✅ If user is already logged in and visits login/register → send to /konvatest
//   if (isPublicPage && session && req.nextUrl.pathname !== "/") {
//     return NextResponse.redirect(new URL("/konvatest", req.url));
//   }

//   // ✅ If user is not logged in and visits a protected page → send to /
//   if (!isPublicPage && !session) {
//     return NextResponse.redirect(new URL("/", req.url));
//   }

//   return NextResponse.next();
// }

// export const config = {
//   matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|api).*)"],
// };


import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|api).*)",
  ],
};
