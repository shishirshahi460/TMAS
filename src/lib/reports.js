import mongoose from "mongoose";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import Course from "@/models/Course";
import Teacher from "@/models/Teacher";
import { percentage } from "@/lib/attendance";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

export class ReportError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const oid = (id) => new mongoose.Types.ObjectId(id);

async function allowedCourseIds(session) {
  if (session.role === "admin") return null; // null = all courses
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String);
}

function dateRange(from, to) {
  if (!from && !to) return {};
  return { date: { $gte: from || "0000-00-00", $lte: to || "9999-12-31" } };
}

function checkDates(...values) {
  for (const v of values) {
    if (v && !DATE_RE.test(v)) throw new ReportError("Invalid date format");
  }
}

function summarize(rows) {
  const p = rows.reduce((n, r) => n + r.present, 0);
  const l = rows.reduce((n, r) => n + r.late, 0);
  const a = rows.reduce((n, r) => n + r.absent, 0);
  const total = p + l + a;
  return { p, l, a, total, pct: percentage(p, l, total) };
}

// One row per student of a course (used by the course and monthly reports)
async function perStudentReport({ courseId, from, to, title, subtitle, filename }) {
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ReportError("Course not found", 404);

  const students = await Student.find({ course: courseId }).sort({ name: 1 }).lean();

  const agg = await Attendance.aggregate([
    { $match: { course: oid(courseId), ...dateRange(from, to) } },
    { $group: { _id: { student: "$student", status: "$status" }, n: { $sum: 1 } } },
  ]);

  const counts = {};
  for (const g of agg) {
    const key = String(g._id.student);
    counts[key] = counts[key] || { Present: 0, Late: 0, Absent: 0 };
    counts[key][g._id.status] = g.n;
  }

  const rows = students.map((s) => {
    const c = counts[String(s._id)] || { Present: 0, Late: 0, Absent: 0 };
    const total = c.Present + c.Late + c.Absent;
    return {
      lcid: s.lcid,
      name: s.name,
      present: c.Present,
      late: c.Late,
      absent: c.Absent,
      total,
      percent: percentage(c.Present, c.Late, total),
    };
  });

  const s = summarize(rows);
  return {
    title,
    subtitle: subtitle.replace("{course}", course.name),
    filename,
    columns: [
      { key: "lcid", header: "LCID" },
      { key: "name", header: "Student" },
      { key: "present", header: "Present" },
      { key: "late", header: "Late" },
      { key: "absent", header: "Absent" },
      { key: "total", header: "Total Classes" },
      { key: "percent", header: "Attendance %" },
    ],
    rows,
    summary: [
      { label: "Students", value: rows.length },
      { label: "Total attended (Present + Late)", value: s.p + s.l },
      { label: "Total absences", value: s.a },
      { label: "Overall attendance %", value: `${s.pct}%` },
    ],
  };
}

export async function buildReport(params, session) {
  const { type, course, lcid, from, to, month } = params;
  const allowed = await allowedCourseIds(session);
  const canCourse = (id) => !allowed || allowed.includes(String(id));

  checkDates(from, to);

  // ---------- Individual student ----------
  if (type === "student") {
    if (!lcid?.trim()) throw new ReportError("Enter the student's LCID");
    const student = await Student.findOne({ lcid: lcid.trim().toUpperCase() })
      .populate("course", "name")
      .lean();
    if (!student) throw new ReportError("No student found with that LCID", 404);
    if (!canCourse(student.course._id)) throw new ReportError("Forbidden", 403);

    const records = await Attendance.find({
      student: student._id,
      ...dateRange(from, to),
    })
      .populate("course", "name")
      .sort({ date: -1, session: 1 })
      .lean();

    const present = records.filter((r) => r.status === "Present").length;
    const late = records.filter((r) => r.status === "Late").length;
    const absent = records.filter((r) => r.status === "Absent").length;
    const total = records.length;

    return {
      title: `Student Attendance Report: ${student.name}`,
      subtitle: `LCID ${student.lcid} | ${student.course.name} | Semester ${student.semester}${
        from || to ? ` | ${from || "start"} to ${to || "today"}` : ""
      }`,
      filename: `student-${student.lcid}`,
      columns: [
        { key: "date", header: "Date" },
        { key: "session", header: "Session" },
        { key: "course", header: "Course" },
        { key: "status", header: "Status" },
      ],
      rows: records.map((r) => ({
        date: r.date,
        session: r.session,
        course: r.course?.name || "",
        status: r.status,
      })),
      summary: [
        { label: "Total classes recorded", value: total },
        { label: "Classes attended (Present + Late)", value: present + late },
        { label: "Late", value: late },
        { label: "Total absences", value: absent },
        { label: "Attendance %", value: `${percentage(present, late, total)}%` },
      ],
    };
  }

  // ---------- Course-wise ----------
  if (type === "course") {
    if (!mongoose.isValidObjectId(course)) throw new ReportError("Select a course");
    if (!canCourse(course)) throw new ReportError("Forbidden", 403);
    return perStudentReport({
      courseId: course,
      from,
      to,
      title: "Course-wise Attendance Report",
      subtitle: `{course}${from || to ? ` | ${from || "start"} to ${to || "today"}` : " | All recorded classes"}`,
      filename: `course-report`,
    });
  }

  // ---------- Monthly summary ----------
  if (type === "monthly") {
    if (!mongoose.isValidObjectId(course)) throw new ReportError("Select a course");
    if (!MONTH_RE.test(month || "")) throw new ReportError("Select a month");
    if (!canCourse(course)) throw new ReportError("Forbidden", 403);
    const [y, m] = month.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return perStudentReport({
      courseId: course,
      from: `${month}-01`,
      to: `${month}-${String(last).padStart(2, "0")}`,
      title: "Monthly Attendance Summary",
      subtitle: `{course} | ${month}`,
      filename: `monthly-${month}`,
    });
  }

  // ---------- Date-wise (one row per class session) ----------
  if (type === "date") {
    if (!from) throw new ReportError("Select a date");
    const end = to || from;

    const match = { ...dateRange(from, end) };
    if (mongoose.isValidObjectId(course)) {
      if (!canCourse(course)) throw new ReportError("Forbidden", 403);
      match.course = oid(course);
    } else if (allowed) {
      match.course = { $in: allowed.map(oid) };
    }

    const agg = await Attendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: { course: "$course", date: "$date", session: "$session", status: "$status" },
          n: { $sum: 1 },
        },
      },
    ]);

    const courseDocs = await Course.find().lean();
    const courseName = Object.fromEntries(courseDocs.map((c) => [String(c._id), c.name]));

    const sessions = {};
    for (const g of agg) {
      const key = `${g._id.date}|${g._id.course}|${g._id.session}`;
      sessions[key] = sessions[key] || {
        date: g._id.date,
        course: courseName[String(g._id.course)] || "",
        session: g._id.session,
        present: 0,
        late: 0,
        absent: 0,
      };
      const field = g._id.status.toLowerCase();
      sessions[key][field] = g.n;
    }

    const rows = Object.values(sessions)
      .map((r) => {
        const total = r.present + r.late + r.absent;
        return { ...r, total, percent: percentage(r.present, r.late, total) };
      })
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          a.course.localeCompare(b.course) ||
          a.session.localeCompare(b.session)
      );

    const s = summarize(rows);
    return {
      title: "Date-wise Attendance Report",
      subtitle: from === end ? from : `${from} to ${end}`,
      filename: `date-report-${from}`,
      columns: [
        { key: "date", header: "Date" },
        { key: "course", header: "Course" },
        { key: "session", header: "Session" },
        { key: "present", header: "Present" },
        { key: "late", header: "Late" },
        { key: "absent", header: "Absent" },
        { key: "total", header: "Total" },
        { key: "percent", header: "Attendance %" },
      ],
      rows,
      summary: [
        { label: "Class sessions", value: rows.length },
        { label: "Total attended (Present + Late)", value: s.p + s.l },
        { label: "Total absences", value: s.a },
        { label: "Overall attendance %", value: `${s.pct}%` },
      ],
    };
  }

  throw new ReportError("Unknown report type");
}