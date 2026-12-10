import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import { requireStudent } from "@/lib/student-auth";

export async function PUT(request) {
  const { error, student } = await requireStudent();
  if (error) return error;

  try {
    const { currentPassword, newPassword } = await request.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: "Both passwords are required" },
        { status: 400 }
      );
    }
    if (String(newPassword).length < 8) {
      return NextResponse.json(
        { success: false, error: "New password must be at least 8 characters" },
        { status: 400 }
      );
    }

    await connectDB();
    const s = await Student.findById(student.id).select("+password");
    if (!s || !(await s.comparePassword(String(currentPassword)))) {
      return NextResponse.json(
        { success: false, error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    s.password = String(newPassword); // hashed by the model
    await s.save();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not update password" }, { status: 500 });
  }
}