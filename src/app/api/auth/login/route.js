import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import { signToken, COOKIE_NAME } from "@/lib/auth";
import { loginGuard, retryAfter, recordFailure, clearFailures, waitText } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const guard = loginGuard("staff", email, request);
    const wait = await retryAfter(guard);
    if (wait) {
      return NextResponse.json(
        { success: false, error: waitText(wait) },
        { status: 429, headers: { "Retry-After": String(wait) } }
      );
    }

    const user = await Teacher.findOne({ email: String(email).toLowerCase().trim() }).select("+password");

    // Same message for every failure so attackers can't tell which emails exist
    if (!user || !user.isActive || !(await user.comparePassword(String(password)))) {
      await recordFailure(guard);
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await clearFailures(guard);

    const token = await signToken({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    });

    response.cookies.set(COOKIE_NAME, token, {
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