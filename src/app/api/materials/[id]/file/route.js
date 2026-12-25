import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Material from "@/models/Material";
import { requireAuth } from "@/lib/auth";
import { canManageCourse, downloadResponse } from "@/lib/materials";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    await connectDB();
    const m = await Material.findById(id).select("+url course fileName fileType").lean();
    if (!m) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    if (!(await canManageCourse(session, m.course))) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    const upstream = await fetch(m.url);
    if (!upstream.ok) return NextResponse.json({ success: false, error: "File not available" }, { status: 404 });
    return downloadResponse(upstream, m);
  } catch {
    return NextResponse.json({ success: false, error: "Could not download" }, { status: 500 });
  }
}