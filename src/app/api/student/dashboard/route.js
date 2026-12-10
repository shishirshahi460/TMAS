import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import { requireStudent } from "@/lib/student-auth";
import { percentage } from "@/lib/attendance";

export const dynamic = "force-dynamic";

// Always uses the logged-in student's own id. There is no id in the request.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const sid = new mongoose.Types.ObjectId(student.id);

    const [agg, recent] = await Promise.all([
      Attendance.aggregate([
        { $match: { student: sid } },
        { $group: { _id: "$status", n: { $sum: 1 } } },
      ]),
      Attendance.find({ student: sid })
        .sort({ date: -1, createdAt: -1 })
        .limit(6)
        .select("date session status")
        .lean(),
    ]);

    const count = Object.fromEntries(agg.map((g) => [g._id, g.n]));
    const present = count.Present || 0;
    const late = count.Late || 0;
    const absent = count.Absent || 0;
    const total = present + late + absent;

    return NextResponse.json({
      success: true,
      student,
      stats: {
        enrolledCourses: student.courseId ? 1 : 0,
        present,
        late,
        absent,
        total,
        percent: percentage(present, late, total),
      },
      recent: recent.map((r) => ({
        _id: String(r._id),
        date: r.date,
        session: r.session,
        status: r.status,
      })),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not load dashboard" },
      { status: 500 }
    );
  }
}