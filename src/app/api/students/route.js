import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import { requireAuth } from "@/lib/auth";
import { resolveSessions } from "@/lib/studentSessions";
import { resolveCourses } from "@/lib/studentCourses";

export const dynamic = "force-dynamic";

async function allowedCourseIds(session) {
  if (session.role === "admin") return null;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String);
}

export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const course = searchParams.get("course");
    const semester = searchParams.get("semester");
    const faculty = searchParams.get("faculty");
    const sessionName = searchParams.get("session");

    const filter = {};
    const allowed = await allowedCourseIds(session);

    if (allowed) {
      if (course && !allowed.includes(course)) return NextResponse.json({ success: true, data: [] });
      filter.courses = course ? course : { $in: allowed };
    } else if (course) {
      filter.courses = course;
    }
    if (semester) filter.semester = Number(semester);
    if (faculty) filter.faculty = faculty;
    if (sessionName) filter.sessions = sessionName;
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ name: { $regex: safe, $options: "i" } }, { lcid: { $regex: safe, $options: "i" } }];
    }

    const students = await Student.find(filter)
      .select("-photo")
      .populate("courses", "name")
      .populate("course", "name")
      .sort({ name: 1 })
      .lean();
    const faculties = await Student.distinct("faculty");
    return NextResponse.json({ success: true, data: JSON.parse(JSON.stringify(students)), faculties });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();

    const c = await resolveCourses(body.courses);
    if (c.error) return NextResponse.json({ success: false, error: c.error }, { status: 400 });

    const allowed = await allowedCourseIds(session);
    if (allowed && !c.courses.every((id) => allowed.includes(id))) {
      return NextResponse.json({ success: false, error: "You can only add students to your assigned courses" }, { status: 403 });
    }

    const r = await resolveSessions(body.sessions);
    if (r.error) return NextResponse.json({ success: false, error: r.error }, { status: 400 });

    const student = await Student.create({
      name: body.name,
      lcid: body.lcid,
      phone: body.phone,
      semester: body.semester,
      course: c.course,
      courses: c.courses,
      faculty: body.faculty,
      sessions: r.sessions,
      shift: r.shift,
    });
    return NextResponse.json({ success: true, data: { _id: student._id } }, { status: 201 });
  } catch (e) {
    const msg = e.code === 11000 ? "A student with this LCID already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}