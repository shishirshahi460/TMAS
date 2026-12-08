import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import "@/models/Course";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    await connectDB();
    const teachers = await Teacher.find()
      .populate("courses", "name")
      .sort({ name: 1 })
      .lean();
    return NextResponse.json({
      success: true,
      data: JSON.parse(JSON.stringify(teachers)),
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const teacher = await Teacher.create({
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role === "admin" ? "admin" : "teacher",
      courses: body.courses || [],
    });
    return NextResponse.json(
      { success: true, data: { _id: teacher._id, email: teacher.email } },
      { status: 201 }
    );
  } catch (e) {
    const msg = e.code === 11000 ? "A user with this email already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}