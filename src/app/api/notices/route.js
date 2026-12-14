import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notice from "@/models/Notice";
import { requireAdmin } from "@/lib/auth";
import { parseNotice } from "@/lib/notices";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    await connectDB();
    const list = await Notice.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("createdBy", "name")
      .lean();

    return NextResponse.json({
      success: true,
      data: list.map((n) => ({
        _id: String(n._id),
        title: n.title,
        message: n.message,
        audience: n.audience,
        studentIds: (n.studentIds || []).map(String),
        staffIds: (n.staffIds || []).map(String),
        readCount: (n.readBy || []).length,
        by: n.createdBy?.name || "",
        createdAt: n.createdAt,
        editedAt: n.editedAt || null,
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load notices" }, { status: 500 });
  }
}

export async function POST(request) {
  const { error, session } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const { value, error: bad } = await parseNotice(body);
    if (bad) return NextResponse.json({ success: false, error: bad }, { status: 400 });
    await Notice.create({ ...value, createdBy: session.id });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not send notice" }, { status: 500 });
  }
}