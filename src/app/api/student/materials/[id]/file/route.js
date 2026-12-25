import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Material from "@/models/Material";
import { requireStudent } from "@/lib/student-auth";
import { downloadResponse } from "@/lib/materials";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    await connectDB();
    const m = await Material.findById(id).select("+url course fileName fileType").lean();
    // Same answer for "missing" and "not your course", so ids cannot be probed
    if (!m || !student.courseIds.includes(String(m.course))) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    const upstream = await fetch(m.url);
    if (!upstream.ok) return NextResponse.json({ success: false, error: "File not available" }, { status: 404 });
    return downloadResponse(upstream, m);
  } catch {
    return NextResponse.json({ success: false, error: "Could not download" }, { status: 500 });
  }
}