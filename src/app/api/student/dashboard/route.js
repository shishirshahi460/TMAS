import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import "@/models/Course";
import { requireStudent } from "@/lib/student-auth";
import { courseStats } from "@/lib/studentStats";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const sid = new mongoose.Types.ObjectId(student.id);

    const [stats, recent] = await Promise.all([
      courseStats(student),
      Attendance.find({ student: sid })
        .sort({ date: -1, createdAt: -1 })
        .limit(6)
        .select("date session status course")
        .populate("course", "name")
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      student,
      stats: {
        enrolledCourses: student.courseIds.length,
        ...stats.overall,
        averageOfCourses: stats.averageOfCourses,
      },
      byCourse: stats.byCourse,
      recent: recent.map((r) => ({
        _id: String(r._id),
        date: r.date,
        session: r.session,
        status: r.status,
        course: r.course?.name || "",
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load dashboard" }, { status: 500 });
  }
}