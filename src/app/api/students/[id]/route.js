import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Attendance from "@/models/Attendance";
import { requireAuth } from "@/lib/auth";
import { resolveSessions } from "@/lib/studentSessions";
import { resolveCourses, courseIdsOf } from "@/lib/studentCourses";

async function allowedIds(session) {
  if (session.role === "admin") return null;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String);
}

// A teacher can reach a student who is in at least one of their courses
function canAccess(allowed, student) {
  if (!allowed) return true;
  return courseIdsOf(student).some((id) => allowed.includes(id));
}

export async function GET(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();
    const student = await Student.findById(id).select("-photo").populate("courses", "name").lean();
    if (!student) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    if (!canAccess(await allowedIds(session), student)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ success: true, data: JSON.parse(JSON.stringify(student)) });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const existing = await Student.findById(id).lean();
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const allowed = await allowedIds(session);
    if (!canAccess(allowed, existing)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const c = await resolveCourses(body.courses);
    if (c.error) return NextResponse.json({ success: false, error: c.error }, { status: 400 });

    let finalCourses = c.courses;
    if (allowed) {
      if (!c.courses.every((cid) => allowed.includes(cid))) {
        return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
      }
      // Keep courses that belong to other teachers
      const keep = courseIdsOf(existing).filter((cid) => !allowed.includes(cid));
      finalCourses = [...new Set([...c.courses, ...keep])];
    }

    const r = await resolveSessions(body.sessions);
    if (r.error) return NextResponse.json({ success: false, error: r.error }, { status: 400 });

    await Student.findByIdAndUpdate(
      id,
      {
        name: body.name,
        lcid: body.lcid,
        phone: body.phone,
        semester: body.semester,
        course: finalCourses[0],
        courses: finalCourses,
        faculty: body.faculty,
        sessions: r.sessions,
        shift: r.shift,
      },
      { runValidators: true }
    );
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "A student with this LCID already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();
    const existing = await Student.findById(id).lean();
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    if (!canAccess(await allowedIds(session), existing)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    await Attendance.deleteMany({ student: id });
    await Student.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}