import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const STAFF_COOKIE = "tmas_token";
const STUDENT_COOKIE = "tmas_student";

const staffPublic = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/manifest.webmanifest",
  "/pwa-icon",
  "/sw.js",
  "/logo.png",
];

const studentPublic = [
  "/student/login",
  "/api/student/auth/login",
  "/api/student/auth/logout",
];

async function getPayload(request, cookieName) {
  const token = request.cookies.get(cookieName)?.value;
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
  const isApi = pathname.startsWith("/api/");

  // ---------- Student portal ----------
  const isStudentArea =
    pathname === "/student" ||
    pathname.startsWith("/student/") ||
    pathname.startsWith("/api/student/");

  if (isStudentArea) {
    const sp = await getPayload(request, STUDENT_COOKIE);
    const valid = sp?.type === "student";
    const isPublic = studentPublic.includes(pathname);

    if (!valid && !isPublic) {
      if (isApi) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/student/login", request.url);
      // Remember a scanned QR link so the student returns to it after login
      if (pathname === "/student/scan") {
        loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
      }
      return NextResponse.redirect(loginUrl);
    }
    if (valid && (pathname === "/student/login" || pathname === "/student")) {
      return NextResponse.redirect(new URL("/student/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // ---------- Staff (admin / teacher) ----------
  const isPublic = staffPublic.some((p) => pathname === p);
  const payload = await getPayload(request, STAFF_COOKIE);

  if (!payload && !isPublic) {
    if (isApi) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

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