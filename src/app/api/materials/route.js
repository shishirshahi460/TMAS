import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { put } from "@vercel/blob";
import connectDB from "@/lib/db";
import Material from "@/models/Material";
import Course from "@/models/Course";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Notice from "@/models/Notice";
import { requireAuth } from "@/lib/auth";
import { MAX_BYTES, CATEGORIES, isAllowed, safeName, canManageCourse } from "@/lib/materials";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const filter = {};
    if (session.role !== "admin") {
      const t = await Teacher.findById(session.id).lean();
      filter.course = { $in: t?.courses || [] };
    }
    const list = await Material.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("course", "name")
      .populate("uploadedBy", "name")
      .lean();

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
          by: m.uploadedBy?.name || "",
          createdAt: m.createdAt,
        })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load materials" }, { status: 500 });
  }
}

export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") || "").trim();
    const category = String(form.get("category") || "Notes");
    const course = String(form.get("course") || "");

    if (!file || typeof file === "string") {
      return NextResponse.json({ success: false, error: "Choose a file" }, { status: 400 });
    }
    if (title.length < 2 || title.length > 120) {
      return NextResponse.json({ success: false, error: "Title must be 2 to 120 characters" }, { status: 400 });
    }
    if (!CATEGORIES.includes(category) || !mongoose.isValidObjectId(course)) {
      return NextResponse.json({ success: false, error: "Choose a course and category" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "File is too large (max 4 MB)" }, { status: 400 });
    }
    if (file.size === 0 || !isAllowed(file.name)) {
      return NextResponse.json(
        { success: false, error: "This file type is not allowed. Use PDF, Word, PowerPoint, Excel, text, image or zip." },
        { status: 400 }
      );
    }

    await connectDB();
    if (!(await canManageCourse(session, course))) {
      return NextResponse.json({ success: false, error: "You are not assigned to this course" }, { status: 403 });
    }
    const courseDoc = await Course.findById(course).lean();
    if (!courseDoc) return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });

    const blob = await put(`materials/${course}/${safeName(file.name)}`, file, {
      access: "public",
      addRandomSuffix: true, // makes the stored address impossible to guess
    });

    const m = await Material.create({
      title,
      category,
      course,
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      size: file.size,
      url: blob.url,
      uploadedBy: session.id,
    });

    // Tell the enrolled students
    const students = await Student.find({ courses: course }).select("_id").lean();
    if (students.length > 0) {
      await Notice.create({
        title: `New material: ${title}`,
        message: `${courseDoc.name} | ${category}\nOpen Materials in your portal to download it.`,
        audience: "selected",
        studentIds: students.map((s) => s._id),
        staffIds: [],
        createdBy: session.id,
      });
    }

    return NextResponse.json({ success: true, id: String(m._id) }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not upload the file" }, { status: 500 });
  }
}