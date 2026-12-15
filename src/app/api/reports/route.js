import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import "@/models/Course";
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
    const course = sp.get("course");
    if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
      return NextResponse.json({ success: false, error: "Invalid date" }, { status: 400 });
    }

    await connectDB();
    const filter = { student: new mongoose.Types.ObjectId(student.id) };
    if (from || to) filter.date = { $gte: from || "0000-00-00", $lte: to || "9999-12-31" };
    if (course && student.courseIds.includes(course)) filter.course = new mongoose.Types.ObjectId(course);

    const records = await Attendance.find(filter)
      .sort({ date: -1, session: 1 })
      .limit(1000)
      .select("date session status course")
      .populate("course", "name")
      .lean();

    const rows = records.map((r) => ({
      _id: String(r._id),
      date: r.date,
      session: r.session,
      status: r.status,
      course: r.course?.name || "",
    }));

    const tally = (list) => {
      const present = list.filter((r) => r.status === "Present").length;
      const late = list.filter((r) => r.status === "Late").length;
      const absent = list.filter((r) => r.status === "Absent").length;
      const total = list.length;
      return { present, late, absent, total, percent: percentage(present, late, total) };
    };

    const names = [...new Set(rows.map((r) => r.course))].sort();
    const byCourse = names.map((n) => ({ name: n, ...tally(rows.filter((r) => r.course === n)) }));
    const avg = byCourse.length
      ? Math.round((byCourse.reduce((n, c) => n + c.percent, 0) / byCourse.length) * 10) / 10
      : 0;

    return NextResponse.json({
      success: true,
      student: {
        name: student.name,
        lcid: student.lcid,
        course: student.courseName,
        semester: student.semester,
      },
      courses: student.courses,
      summary: tally(rows),
      averageOfCourses: avg,
      byCourse,
      rows,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load report" }, { status: 500 });
  }
}