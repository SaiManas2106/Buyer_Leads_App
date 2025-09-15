import { NextResponse, NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const session = req.cookies.get("session")?.value;
  const url = req.nextUrl;
  const protectedPaths = [/^\/buyers(\/.*)?$/, /^\/api\/buyers(\/.*)?$/, /^\/api\/tags$/];

  const isProtected = protectedPaths.some(rx => rx.test(url.pathname));
  if (isProtected && !session) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/buyers/:path*", "/api/buyers/:path*", "/api/tags"]
};
