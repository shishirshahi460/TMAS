import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Course from "@/models/Course";
import Student from "@/models/Student";
import { requireAdmin } from "@/lib/auth";
import { cleanDays } from "@/lib/schedule";

export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_courses");
  if (error) return error;
  try {
    const { id } = await params;
    const body = await request.json();
    await connectDB();
    const course = await Course.findByIdAndUpdate(
      id,
      {
        name: body.name,
        code: body.code || undefined,
        description: body.description,
        scheduleDays: cleanDays(body.scheduleDays),
      },
      { new: true, runValidators: true }
    );
    if (!course) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: course });
  } catch (e) {
    const msg = e.code === 11000 ? "A course with this name or code already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_courses");
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();
    const used = await Student.countDocuments({ courses: id });
    if (used > 0) {
      return NextResponse.json(
        { success: false, error: `Cannot delete: ${used} student(s) are enrolled in this course` },
        { status: 400 }
      );
    }
    await Course.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}