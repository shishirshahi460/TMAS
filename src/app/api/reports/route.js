import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { buildReport, ReportError } from "@/lib/reports";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const report = await buildReport(params, session);
    return NextResponse.json({ success: true, data: report });
  } catch (e) {
    const status = e instanceof ReportError ? e.status : 500;
    return NextResponse.json({ success: false, error: e.message }, { status });
  }
}