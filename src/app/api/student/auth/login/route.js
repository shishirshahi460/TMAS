import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import { signStudentToken, STUDENT_COOKIE } from "@/lib/student-auth";
import { loginGuard, retryAfter, recordFailure, clearFailures, waitText } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const lcid = String(body.lcid || "").trim().toUpperCase();
    const password = String(body.password || "");

    if (!lcid || !password) {
      return NextResponse.json(
        { success: false, error: "Student ID and password are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const guard = loginGuard("student", lcid, request);
    const wait = await retryAfter(guard);
    if (wait) {
      return NextResponse.json(
        { success: false, error: waitText(wait) },
        { status: 429, headers: { "Retry-After": String(wait) } }
      );
    }

    const s = await Student.findOne({ lcid }).select("+password name lcid portalActive");

    // Same message for every failure so nobody can tell which IDs exist
    const ok = s && s.portalActive && s.password && (await s.comparePassword(password));
    if (!ok) {
      await recordFailure(guard);
      return NextResponse.json(
        { success: false, error: "Invalid student ID or password" },
        { status: 401 }
      );
    }

    await clearFailures(guard);

    const token = await signStudentToken({ id: String(s._id), lcid: s.lcid });

    const response = NextResponse.json({ success: true });
    response.cookies.set(STUDENT_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}