import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Notice from "@/models/Notice";
import { requireAdmin } from "@/lib/auth";
import { findLow } from "@/lib/lowAttendance";

export async function POST(request) {
  const { error, session } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    const body = await request.json();
    const threshold = Math.min(100, Math.max(1, Number(body.threshold) || 75));
    const min = Math.min(100, Math.max(1, Number(body.min) || 3));
    const course = typeof body.course === "string" ? body.course : "";
    const picked = new Set(
      (Array.isArray(body.studentIds) ? body.studentIds : []).map(String).filter((i) => mongoose.isValidObjectId(i))
    );
    if (picked.size === 0) {
      return NextResponse.json({ success: false, error: "Select at least one student" }, { status: 400 });
    }
    if (picked.size > 200) {
      return NextResponse.json({ success: false, error: "Select at most 200 students at a time" }, { status: 400 });
    }

    await connectDB();
    // Recalculated on the server: only students who really are below the threshold are notified
    const rows = (await findLow({ session, threshold, min, course })).filter((r) => picked.has(r.student));

    const byStudent = {};
    for (const r of rows) (byStudent[r.student] = byStudent[r.student] || []).push(r);

    const notices = Object.entries(byStudent).map(([studentId, list]) => ({
      title: "Low attendance warning",
      message:
        `Your attendance is below ${threshold}%:\n` +
        list.map((r) => `- ${r.courseName}: ${r.percent}% (${r.present + r.late}/${r.total} classes)`).join("\n") +
        `\n\nPlease attend your classes regularly.`,
      audience: "selected",
      studentIds: [studentId],
      staffIds: [],
      createdBy: session.id,
    }));

    if (notices.length === 0) {
      return NextResponse.json({ success: false, error: "None of the selected students are below the limit" }, { status: 400 });
    }
    await Notice.insertMany(notices);
    return NextResponse.json({ success: true, sent: notices.length });
  } catch {
    return NextResponse.json({ success: false, error: "Could not send notices" }, { status: 500 });
  }
}