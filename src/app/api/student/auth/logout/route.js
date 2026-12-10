import { NextResponse } from "next/server";
import { STUDENT_COOKIE } from "@/lib/student-auth";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(STUDENT_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}