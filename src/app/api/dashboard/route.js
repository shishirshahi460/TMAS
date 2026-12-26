import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Course from "@/models/Course";
import Attendance from "@/models/Attendance";
import Routine from "@/models/Routine";
import "@/models/Session";
import { requireAuth } from "@/lib/auth";
import { todayString } from "@/lib/date";
import { weekdayOf } from "@/lib/schedule";
import { catchUp } from "@/lib/autoAttendance";

export const dynamic = "force-dynamic";

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    await catchUp();

    const today = todayString();
    const isTeacher = session.role !== "admin";

    // Teachers only see their assigned courses
    let ids = null;
    if (isTeacher) {
      const t = await Teacher.findById(session.id).lean();
      ids = (t?.courses || []).map(String).filter((i) => mongoose.isValidObjectId(i));
    }
    const oids = ids ? ids.map((i) => new mongoose.Types.ObjectId(i)) : null;

    const attFilter = oids ? { course: { $in: oids } } : {};
    const studentFilter = oids ? { courses: { $in: oids } } : {};
    const routineFilter = { day: weekdayOf(today), ...(oids ? { course: { $in: oids } } : {}) };
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

    const [
      totalStudents,
      totalTeachers,
      totalCourses,
      presentToday,
      absentToday,
      lateToday,
      recent,
      attAgg,
      classCount,
      chartAgg,
      registrations,
      perCourse,
      todayClasses,
    ] = await Promise.all([
      Student.countDocuments(studentFilter),
      isTeacher ? Promise.resolve(null) : Teacher.countDocuments({ role: "teacher" }),
      oids ? oids.length : Course.countDocuments(),
      Attendance.countDocuments({ ...attFilter, date: today, status: { $in: ["Present", "Late"] } }),
      Attendance.countDocuments({ ...attFilter, date: today, status: "Absent" }),
      Attendance.countDocuments({ ...attFilter, date: today, status: "Late" }),
      Attendance.find(attFilter)
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("student", "name lcid")
        .populate("course", "name")
        .populate("teacher", "name")
        .lean(),
      Attendance.aggregate([{ $match: attFilter }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Attendance.aggregate([
        { $match: attFilter },
        { $group: { _id: { c: "$course", d: "$date", s: "$session" } } },
        { $count: "n" },
      ]),
      Attendance.aggregate([
        { $match: { ...attFilter, date: { $gte: days[0], $lte: today } } },
        { $group: { _id: { d: "$date", s: "$status" }, n: { $sum: 1 } } },
      ]),
      Student.find(studentFilter)
        .select("name lcid createdAt courses")
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("courses", "name")
        .lean(),
      Student.aggregate([
        { $match: studentFilter },
        { $unwind: "$courses" },
        ...(oids ? [{ $match: { courses: { $in: oids } } }] : []),
        { $group: { _id: "$courses", count: { $sum: 1 } } },
        { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "course" } },
        { $unwind: "$course" },
        { $project: { _id: 0, name: "$course.name", students: "$count" } },
        { $sort: { name: 1 } },
      ]),
      oids && oids.length === 0
        ? Promise.resolve([])
        : Routine.find(routineFilter)
            .populate("course", "name")
            .populate("session", "name time order")
            .lean(),
    ]);

    const chart = days.map((d) => {
      const get = (s) => chartAgg.find((g) => g._id.d === d && g._id.s === s)?.n || 0;
      return { date: d.slice(5), present: get("Present"), late: get("Late"), absent: get("Absent") };
    });

    return NextResponse.json({
      success: true,
      data: {
        scope: isTeacher ? "teacher" : "admin",
        totalStudents,
        totalTeachers,
        totalCourses,
        presentToday,
        absentToday,
        lateToday,
        attendance: (() => {
          const c = Object.fromEntries(attAgg.map((g) => [g._id, g.n]));
          const present = (c.Present || 0) + (c.Late || 0);
          const absent = c.Absent || 0;
          const total = present + absent;
          return {
            classes: classCount[0]?.n || 0,
            present,
            absent,
            total,
            percent: total ? Math.round((present / total) * 1000) / 10 : 0,
          };
        })(),
        chart,
        recent: JSON.parse(JSON.stringify(recent)),
        registrations: registrations.map((s) => ({
          _id: String(s._id),
          name: s.name,
          lcid: s.lcid,
          createdAt: s.createdAt,
          courses: (s.courses || []).map((c) => c.name).join(", "),
        })),
        perCourse,
        todayClasses: todayClasses
          .filter((r) => r.course && r.session)
          .sort((a, b) => (a.session.order ?? 0) - (b.session.order ?? 0))
          .map((r) => ({
            _id: String(r._id),
            course: r.course.name,
            courseId: String(r.course._id),
            session: r.session.name,
            time: r.session.time,
          })),
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}