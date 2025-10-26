// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const token = req.cookies.get("auth_token")?.value;
  const { pathname } = req.nextUrl;
  
  console.log('🛡️ Middleware executing:');
  console.log('   Path:', pathname);
  console.log('   Token:', token ? 'Present' : 'Missing');

  // ✅ If user has token and tries to access login page, redirect to admin
  if (pathname === "/admin-login") {
    if (token) {
      console.log('   🔄 Redirecting authenticated user from login to /admin');
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  // ✅ If user has token and is on home page, optionally redirect to admin
  if (pathname === "/" && token) {
    // You can choose to redirect or keep them on home page
    // Uncomment the next line if you want to redirect logged-in users to admin
    // return NextResponse.redirect(new URL("/admin", req.url));
    console.log('   ✅ Logged-in user on home page - allowing access');
    return NextResponse.next();
  }

  // ✅ Protect admin routes
  if (pathname.startsWith("/admin")) {
    if (!token) {
      console.log('   🚫 No token - redirecting to login');
      const loginUrl = new URL("/admin-login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/admin-login"
  ],
};