import mongoose from "mongoose";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import Course from "@/models/Course";
import Teacher from "@/models/Teacher";
import { percentage } from "@/lib/attendance";

const oid = (id) => new mongoose.Types.ObjectId(id);

async function allowedCourses(session) {
  if (session.role === "admin") return null; // all courses
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String);
}

export function cleanParams(sp) {
  const threshold = Math.min(100, Math.max(1, Number(sp.get("threshold")) || 75));
  const min = Math.min(100, Math.max(1, Number(sp.get("min")) || 3));
  const course = sp.get("course") || "";
  return { threshold, min, course };
}

// One row per student per course whose attendance is below the threshold
export async function findLow({ session, threshold, min, course }) {
  const allowed = await allowedCourses(session);
  const match = {};

  if (course && mongoose.isValidObjectId(course)) {
    if (allowed && !allowed.includes(course)) return [];
    match.course = oid(course);
  } else if (allowed) {
    if (allowed.length === 0) return [];
    match.course = { $in: allowed.map(oid) };
  }

  const agg = await Attendance.aggregate([
    { $match: match },
    { $group: { _id: { s: "$student", c: "$course", st: "$status" }, n: { $sum: 1 } } },
  ]);

  const map = {};
  for (const g of agg) {
    const key = `${g._id.s}|${g._id.c}`;
    map[key] = map[key] || { student: String(g._id.s), course: String(g._id.c), present: 0, late: 0, absent: 0 };
    map[key][g._id.st.toLowerCase()] = g.n;
  }

  const rows = Object.values(map)
    .map((r) => {
      const total = r.present + r.late + r.absent;
      return { ...r, total, percent: percentage(r.present, r.late, total) };
    })
    .filter((r) => r.total >= min && r.percent < threshold);

  if (rows.length === 0) return [];

  const [students, courses] = await Promise.all([
    Student.find({ _id: { $in: [...new Set(rows.map((r) => r.student))] } })
      .select("name lcid")
      .lean(),
    Course.find({ _id: { $in: [...new Set(rows.map((r) => r.course))] } })
      .select("name")
      .lean(),
  ]);
  const sName = Object.fromEntries(students.map((s) => [String(s._id), s]));
  const cName = Object.fromEntries(courses.map((c) => [String(c._id), c.name]));

  return rows
    .filter((r) => sName[r.student])
    .map((r) => ({
      ...r,
      name: sName[r.student].name,
      lcid: sName[r.student].lcid,
      courseName: cName[r.course] || "Course",
    }))
    .sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name));
}