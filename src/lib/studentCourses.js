import mongoose from "mongoose";
import Course from "@/models/Course";

// Validates chosen course ids. Returns { courses, course } or { error }.
export async function resolveCourses(ids) {
  const list = [...new Set((Array.isArray(ids) ? ids : []).map(String))].filter((i) =>
    mongoose.isValidObjectId(i)
  );
  if (list.length === 0) return { error: "Select at least one course" };
  const n = await Course.countDocuments({ _id: { $in: list } });
  if (n !== list.length) return { error: "Invalid course selected" };
  return { courses: list, course: list[0] };
}

// All course ids of a student document (works for older records too)
export function courseIdsOf(student) {
  if (student.courses?.length) return student.courses.map((c) => String(c._id || c));
  return student.course ? [String(student.course._id || student.course)] : [];
}