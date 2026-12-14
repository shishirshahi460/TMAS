import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Notice from "@/models/Notice";
import { requireAdmin } from "@/lib/auth";
import { parseNotice } from "@/lib/notices";

const notFound = () =>
  NextResponse.json({ success: false, error: "Notice not found" }, { status: 404 });

export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    const body = await request.json();
    await connectDB();

    const { value, error: bad } = await parseNotice(body);
    if (bad) return NextResponse.json({ success: false, error: bad }, { status: 400 });

    // Editing marks the notice unread again for everyone
    const n = await Notice.findByIdAndUpdate(id, {
      $set: { ...value, readBy: [], editedAt: new Date() },
    });
    if (!n) return notFound();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not update notice" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    await connectDB();
    const n = await Notice.findByIdAndDelete(id);
    if (!n) return notFound();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not delete notice" }, { status: 500 });
  }
}