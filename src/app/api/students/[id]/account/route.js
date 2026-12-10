import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import { requireAdmin } from "@/lib/auth";

// Only Super Admin, or an Admin with "manage_student_accounts", can use this.
// Teachers and students cannot.
export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_student_accounts");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
    }
    const body = await request.json();
    await connectDB();

    const student = await Student.findById(id).select("+password");
    if (!student) {
      return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
    }

    const password = body.password ? String(body.password) : "";
    if (password) {
      if (password.length < 8) {
        return NextResponse.json(
          { success: false, error: "Password must be at least 8 characters" },
          { status: 400 }
        );
      }
      student.password = password; // hashed by the model
    }

    if (body.active !== undefined) {
      if (body.active && !student.password) {
        return NextResponse.json(
          { success: false, error: "Set a password first to activate this account" },
          { status: 400 }
        );
      }
      student.portalActive = !!body.active;
    }

    await student.save();
    return NextResponse.json({ success: true, portalActive: student.portalActive });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}