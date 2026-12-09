import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "tmas_token";

const publicPaths = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/manifest.webmanifest",
  "/pwa-icon",
  "/sw.js",
];

async function getPayload(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const isPublic = publicPaths.some((p) => pathname === p);
  const isApi = pathname.startsWith("/api/");
  const payload = await getPayload(request);

  // Not logged in
  if (!payload && !isPublic) {
    if (isApi) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Already logged in, visiting the login page
  if (payload && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Roles and permissions are NOT checked here, because the token can be stale.
  // The APIs check the real role from the database on every request.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};