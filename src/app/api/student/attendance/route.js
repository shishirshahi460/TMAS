import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import "@/models/Course";
import { requireStudent } from "@/lib/student-auth";
import { percentage } from "@/lib/attendance";
import { courseStats } from "@/lib/studentStats";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-\d{2}$/;

// Only the logged-in student's own records. No student id in the request.
export async function GET(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const sid = new mongoose.Types.ObjectId(student.id);
    const sp = new URL(request.url).searchParams;
    const month = sp.get("month");
    const course = sp.get("course");

    const stats = await courseStats(student);

    const filter = { student: sid };
    if (course && stats.byCourse.some((c) => c.courseId === course)) {
      filter.course = new mongoose.Types.ObjectId(course);
    }

    const agg = await Attendance.aggregate([
      { $match: filter },
      { $group: { _id: { m: { $substrBytes: ["$date", 0, 7] }, s: "$status" }, n: { $sum: 1 } } },
    ]);

    const byMonth = {};
    for (const g of agg) {
      const m = g._id.m;
      byMonth[m] = byMonth[m] || { month: m, present: 0, late: 0, absent: 0 };
      byMonth[m][g._id.s.toLowerCase()] = g.n;
    }
    const months = Object.values(byMonth)
      .map((m) => {
        const total = m.present + m.late + m.absent;
        return { ...m, total, percent: percentage(m.present, m.late, total) };
      })
      .sort((a, b) => b.month.localeCompare(a.month));

    const recordFilter = { ...filter };
    if (month && MONTH_RE.test(month)) recordFilter.date = { $regex: `^${month}` };

    const records = await Attendance.find(recordFilter)
      .sort({ date: -1, session: 1 })
      .limit(200)
      .select("date session status course")
      .populate("course", "name")
      .lean();

    return NextResponse.json({
      success: true,
      overall: stats.overall,
      averageOfCourses: stats.averageOfCourses,
      byCourse: stats.byCourse,
      months,
      records: records.map((r) => ({
        _id: String(r._id),
        date: r.date,
        session: r.session,
        status: r.status,
        course: r.course?.name || "",
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load attendance" }, { status: 500 });
  }
}