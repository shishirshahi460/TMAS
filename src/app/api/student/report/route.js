import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import { requireStudent } from "@/lib/student-auth";
import { percentage } from "@/lib/attendance";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Only the logged-in student's own records. No student id in the request.
export async function GET(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    const sp = new URL(request.url).searchParams;
    const from = sp.get("from");
    const to = sp.get("to");
    if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
      return NextResponse.json({ success: false, error: "Invalid date" }, { status: 400 });
    }

    await connectDB();
    const filter = { student: new mongoose.Types.ObjectId(student.id) };
    if (from || to) filter.date = { $gte: from || "0000-00-00", $lte: to || "9999-12-31" };

    const records = await Attendance.find(filter)
      .sort({ date: -1, session: 1 })
      .limit(1000)
      .select("date session status")
      .lean();

    const present = records.filter((r) => r.status === "Present").length;
    const late = records.filter((r) => r.status === "Late").length;
    const absent = records.filter((r) => r.status === "Absent").length;
    const total = records.length;

    return NextResponse.json({
      success: true,
      student: {
        name: student.name,
        lcid: student.lcid,
        course: student.courseName,
        semester: student.semester,
      },
      summary: { present, late, absent, total, percent: percentage(present, late, total) },
      rows: records.map((r) => ({
        _id: String(r._id),
        date: r.date,
        session: r.session,
        status: r.status,
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load report" }, { status: 500 });
  }
}