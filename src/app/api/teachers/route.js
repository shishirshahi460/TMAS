import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import "@/models/Course";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin("manage_teachers");
  if (error) return error;
  try {
    await connectDB();
    const teachers = await Teacher.find({ role: "teacher" })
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
  const { error } = await requireAdmin("manage_teachers");
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const courses = (body.courses || []).filter((c) => mongoose.isValidObjectId(c));
    const teacher = await Teacher.create({
      name: body.name,
      email: body.email,
      password: body.password,
      role: "teacher", // always teacher here, whatever the request says
      courses,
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