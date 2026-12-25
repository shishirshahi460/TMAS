import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { del } from "@vercel/blob";
import connectDB from "@/lib/db";
import Material from "@/models/Material";
import { requireAuth } from "@/lib/auth";
import { canManageCourse } from "@/lib/materials";

export const runtime = "nodejs";

export async function DELETE(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    await connectDB();
    const m = await Material.findById(id).select("+url course").lean();
    if (!m) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    if (!(await canManageCourse(session, m.course))) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    try {
      await del(m.url);
    } catch {
      // The record is still removed if the stored file is already gone
    }
    await Material.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not delete" }, { status: 500 });
  }
}