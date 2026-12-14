import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Routine from "@/models/Routine";
import { requireStudent } from "@/lib/student-auth";
import { studentAttends } from "@/lib/studentSessions";

export const dynamic = "force-dynamic";

// Only the logged-in student's own course and sessions. No ids in the request.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();

    const list = student.courseId
      ? await Routine.find({ course: student.courseId })
          .populate("session", "name time shift order")
          .lean()
      : [];

    const mine = list.filter(
      (r) => r.session && studentAttends(student, r.session.name, r.session.shift)
    );

    const days = Array.from({ length: 7 }, (_, day) => ({
      day,
      items: mine
        .filter((r) => r.day === day)
        .sort((a, b) => (a.session.order ?? 0) - (b.session.order ?? 0))
        .map((r) => ({
          _id: String(r._id),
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