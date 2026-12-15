import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Course from "@/models/Course";
import Student from "@/models/Student";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { cleanDays } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    let filter = {};
    if (session.role !== "admin") {
      const Teacher = (await import("@/models/Teacher")).default;
      const t = await Teacher.findById(session.id).lean();
      filter = { _id: { $in: t?.courses || [] } };
    }
    const courses = await Course.find(filter).sort({ name: 1 }).lean();
    const counts = await Student.aggregate([
      { $unwind: "$courses" },
      { $group: { _id: "$courses", n: { $sum: 1 } } },
    ]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    const data = courses.map((c) => ({
      ...c,
      _id: String(c._id),
      scheduleDays: c.scheduleDays || [],
      studentCount: map[String(c._id)] || 0,
    }));
    return NextResponse.json({ success: true, data });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin("manage_courses");
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const course = await Course.create({
      name: body.name,
      code: body.code || undefined,
      description: body.description,
      scheduleDays: cleanDays(body.scheduleDays),
    });
    return NextResponse.json({ success: true, data: course }, { status: 201 });
  } catch (e) {
    const msg = e.code === 11000 ? "A course with this name or code already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}