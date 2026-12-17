import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import ClassException from "@/models/ClassException";
import ClassRun from "@/models/ClassRun";
import Attendance from "@/models/Attendance";
import Course from "@/models/Course";
import Session from "@/models/Session";
import Student from "@/models/Student";
import Notice from "@/models/Notice";
import { requireAdmin } from "@/lib/auth";
import { sessionStudentFilter } from "@/lib/studentSessions";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET() {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    await connectDB();
    const list = await ClassException.find().sort({ date: -1 }).limit(100).populate("course", "name").lean();
    return NextResponse.json({
      success: true,
      data: list
        .filter((e) => e.course)
        .map((e) => ({
          _id: String(e._id),
          course: e.course.name,
          date: e.date,
          session: e.session,
          type: e.type,
          reason: e.reason || "",
        })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load class changes" }, { status: 500 });
  }
}

export async function POST(request) {
  const { error, session } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const b = await request.json();
    const type = String(b.type || "");
    const sessionName = String(b.session || "");
    const reason = String(b.reason || "").trim().slice(0, 200);

    if (!mongoose.isValidObjectId(b.course) || !DATE_RE.test(b.date || "") || !["cancelled", "extra"].includes(type)) {
      return NextResponse.json({ success: false, error: "Course, date and type are required" }, { status: 400 });
    }

    await connectDB();
    const [course, sessionDef] = await Promise.all([
      Course.findById(b.course).lean(),
      Session.findOne({ name: sessionName }).lean(),
    ]);
    if (!course || !sessionDef) {
      return NextResponse.json({ success: false, error: "Invalid course or session" }, { status: 400 });
    }

    try {
      await ClassException.create({
        course: b.course, date: b.date, session: sessionName, type, reason, createdBy: session.id,
      });
    } catch (e) {
      if (e.code === 11000) {
        return NextResponse.json({ success: false, error: "This change already exists" }, { status: 400 });
      }
      throw e;
    }

    const filter = { course: b.course, date: b.date, session: sessionName };
    if (type === "cancelled") {
      // Cancelled classes must not count as absences. Records entered by a teacher or QR are kept.
      await Attendance.deleteMany({ ...filter, source: "auto" });
    }
    await ClassRun.deleteOne(filter); // lets the class be processed again with the new rule

    // Tell the affected students
    const students = await Student.find({ courses: b.course, ...sessionStudentFilter(sessionName, sessionDef.shift) })
      .select("_id")
      .lean();
    if (students.length > 0) {
      await Notice.create({
        title: type === "cancelled" ? `Class cancelled: ${course.name}` : `Extra class: ${course.name}`,
        message: `${sessionName} (${sessionDef.time}) on ${b.date} is ${type === "cancelled" ? "cancelled" : "scheduled as an extra class"}.${reason ? `\n\n${reason}` : ""}`,
        audience: "selected",
        studentIds: students.map((s) => s._id),
        staffIds: [],
        createdBy: session.id,
      });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not save the change" }, { status: 500 });
  }
}