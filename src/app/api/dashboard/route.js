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

    const [
      totalStudents,
      totalTeachers,
      totalCourses,
      presentToday,
      absentToday,
      recent,
      attAgg,
      classCount,
      perCourse,
      todayClasses,
    ] = await Promise.all([
      Student.countDocuments(studentFilter),
      isTeacher ? Promise.resolve(null) : Teacher.countDocuments({ role: "teacher" }),
      oids ? oids.length : Course.countDocuments(),
      Attendance.countDocuments({ ...attFilter, date: today, status: { $in: ["Present", "Late"] } }),
      Attendance.countDocuments({ ...attFilter, date: today, status: "Absent" }),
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
      isTeacher && oids.length
        ? Routine.find({ course: { $in: oids }, day: weekdayOf(today) })
            .populate("course", "name")
            .populate("session", "name time order")
            .lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        scope: isTeacher ? "teacher" : "admin",
        totalStudents,
        totalTeachers,
        totalCourses,
        presentToday,
        absentToday,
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
        recent: JSON.parse(JSON.stringify(recent)),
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