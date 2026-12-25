import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Material from "@/models/Material";
import { requireStudent } from "@/lib/student-auth";

export const dynamic = "force-dynamic";

// Only files of the courses the logged-in student is enrolled in. No ids in the request.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const list = student.courseIds.length
      ? await Material.find({ course: { $in: student.courseIds } })
          .sort({ createdAt: -1 })
          .limit(300)
          .populate("course", "name")
          .lean()
      : [];

    return NextResponse.json({
      success: true,
      data: list
        .filter((m) => m.course)
        .map((m) => ({
          _id: String(m._id),
          title: m.title,
          category: m.category,
          course: m.course.name,
          fileName: m.fileName,
          size: m.size,
          createdAt: m.createdAt,
        })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load materials" }, { status: 500 });
  }
}