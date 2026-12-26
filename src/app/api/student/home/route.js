import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Routine from "@/models/Routine";
import Notice from "@/models/Notice";
import "@/models/Course";
import "@/models/Session";
import { requireStudent } from "@/lib/student-auth";
import { courseStats } from "@/lib/studentStats";
import { studentFilter } from "@/lib/notices";
import { studentAttends } from "@/lib/studentSessions";
import { todayString } from "@/lib/date";
import { weekdayOf } from "@/lib/schedule";

export const dynamic = "force-dynamic";

// Only the logged-in student's own data. No ids in the request.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();

    const [stats, routine, notices] = await Promise.all([
      courseStats(student),
      student.courseIds.length
        ? Routine.find({ course: { $in: student.courseIds }, day: weekdayOf(todayString()) })
            .populate("course", "name")
            .populate("session", "name time shift order")
            .lean()
        : Promise.resolve([]),
      Notice.find(studentFilter(student))
        .sort({ createdAt: -1 })
        .limit(3)
        .select("title message createdAt readBy")
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      percent: stats.overall.percent,
      total: stats.overall.total,
      today: routine
        .filter((r) => r.course && r.session && studentAttends(student, r.session.name, r.session.shift))
        .sort((a, b) => (a.session.order ?? 0) - (b.session.order ?? 0))
        .map((r) => ({
          _id: String(r._id),
          course: r.course.name,
          session: r.session.name,
          time: r.session.time,
        })),
      notices: notices.map((n) => ({
        _id: String(n._id),
        title: n.title,
        message: n.message,
        createdAt: n.createdAt,
        read: (n.readBy || []).some((x) => String(x) === student.id),
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load home" }, { status: 500 });
  }
}