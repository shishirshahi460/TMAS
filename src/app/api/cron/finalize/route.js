import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { catchUp } from "@/lib/autoAttendance";

export const dynamic = "force-dynamic";

// Called by Vercel Cron (or any external scheduler) with: Authorization: Bearer <CRON_SECRET>
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectDB();
    const result = await catchUp({ force: true });
    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json({ success: false, error: "Failed" }, { status: 500 });
  }
}