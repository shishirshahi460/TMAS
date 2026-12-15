import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Routine from "@/models/Routine";
import "@/models/Course";
import { requireStudent } from "@/lib/student-auth";
import { studentAttends } from "@/lib/studentSessions";

export const dynamic = "force-dynamic";

// Routine of every course the logged-in student is enrolled in.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();

    const list = student.courseIds.length
      ? await Routine.find({ course: { $in: student.courseIds } })
          .populate("session", "name time shift order")
          .populate("course", "name")
          .lean()
      : [];

    const mine = list.filter(
      (r) => r.session && r.course && studentAttends(student, r.session.name, r.session.shift)
    );

    const days = Array.from({ length: 7 }, (_, day) => ({
      day,
      items: mine
        .filter((r) => r.day === day)
        .sort((a, b) => (a.session.order ?? 0) - (b.session.order ?? 0))
        .map((r) => ({
          _id: String(r._id),
          course: r.course.name,
          session: r.session.name,
          time: r.session.time,
          note: r.note || "",
        })),
    }));

    return NextResponse.json({
      success: true,
      course: student.courseName,
      shift: student.sessions?.length ? student.sessions.join(", ") : student.shift,
      days,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load routine" }, { status: 500 });
  }
}