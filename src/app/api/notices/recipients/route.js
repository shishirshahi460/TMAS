import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdmin("manage_notices");
  if (error) return error;
  try {
    await connectDB();
    const [students, staff] = await Promise.all([
      Student.find().select("name lcid").sort({ name: 1 }).lean(),
      Teacher.find({ isActive: true }).select("name role").sort({ name: 1 }).lean(),
    ]);
    return NextResponse.json({
      success: true,
      students: students.map((s) => ({ _id: String(s._id), name: s.name, sub: s.lcid })),
      staff: staff.map((t) => ({ _id: String(t._id), name: t.name, role: t.role })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load recipients" }, { status: 500 });
  }
}