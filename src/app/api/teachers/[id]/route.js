import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import Attendance from "@/models/Attendance";
import { requireAdmin } from "@/lib/auth";

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const teacher = await Teacher.findById(id).select("+password");
    if (!teacher) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }

    // Do not let the last admin lose admin access or be deactivated
    const demoting = teacher.role === "admin" && (body.role !== "admin" || body.isActive === false);
    if (demoting) {
      const otherAdmins = await Teacher.countDocuments({
        role: "admin",
        isActive: true,
        _id: { $ne: id },
      });
      if (otherAdmins === 0) {
        return NextResponse.json(
          { success: false, error: "At least one active admin is required" },
          { status: 400 }
        );
      }
    }

    teacher.name = body.name;
    teacher.email = body.email;
    teacher.role = body.role === "admin" ? "admin" : "teacher";
    teacher.courses = body.courses || [];
    teacher.isActive = body.isActive !== false;
    if (body.password) teacher.password = body.password; // hashed by the model

    await teacher.save();
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "A user with this email already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error, session } = await requireAdmin();
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();

    if (id === session.id) {
      return NextResponse.json(
        { success: false, error: "You cannot delete your own account" },
        { status: 400 }
      );
    }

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

    await Teacher.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}