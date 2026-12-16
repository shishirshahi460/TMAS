import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { cleanParams, findLow } from "@/lib/lowAttendance";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const p = cleanParams(new URL(request.url).searchParams);
    const data = await findLow({ session, ...p });
    return NextResponse.json({ success: true, ...p, data });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load the list" }, { status: 500 });
  }
}