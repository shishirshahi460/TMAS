import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import Attendance from "@/models/Attendance";
import { requireAdmin } from "@/lib/auth";

const notFound = () =>
  NextResponse.json({ success: false, error: "Teacher not found" }, { status: 404 });

export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_teachers");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    const body = await request.json();
    await connectDB();

    // Only plain teachers can be edited here. Admins / Super Admin look "not found".
    const teacher = await Teacher.findOne({ _id: id, role: "teacher" }).select("+password");
    if (!teacher) return notFound();

    teacher.name = body.name;
    teacher.email = body.email;
    teacher.courses = (body.courses || []).filter((c) => mongoose.isValidObjectId(c));
    teacher.isActive = body.isActive !== false;
    if (body.password) teacher.password = body.password; // hashed by the model
    // role is never changed here

    await teacher.save();
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "A user with this email already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_teachers");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    await connectDB();

    const teacher = await Teacher.findOne({ _id: id, role: "teacher" }).lean();
    if (!teacher) return notFound();

    const recorded = await Attendance.countDocuments({ teacher: id });
    if (recorded > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `This teacher recorded ${recorded} attendance entries. Deactivate the account instead of deleting it.`,
        },
        { status: 400 }
      );
    }

    await Teacher.deleteOne({ _id: id, role: "teacher" });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}