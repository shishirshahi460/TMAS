import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Course from "@/models/Course";
import Attendance from "@/models/Attendance";
import { todayString } from "@/lib/date";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const today = todayString();

    const [
      totalStudents,
      totalTeachers,
      totalCourses,
      presentToday,
      absentToday,
      recent,
      perCourse,
    ] = await Promise.all([
      Student.countDocuments(),
      Teacher.countDocuments({ role: "teacher" }),
      Course.countDocuments(),
      Attendance.countDocuments({ date: today, status: { $in: ["Present", "Late"] } }),
      Attendance.countDocuments({ date: today, status: "Absent" }),
      Attendance.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("student", "name lcid")
        .populate("course", "name")
        .populate("teacher", "name")
        .lean(),
      Student.aggregate([
        { $unwind: "$courses" },
        { $group: { _id: "$courses", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "courses",
            localField: "_id",
            foreignField: "_id",
            as: "course",
          },
        },
        { $unwind: "$course" },
        { $project: { _id: 0, name: "$course.name", students: "$count" } },
        { $sort: { name: 1 } },
      ]),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        totalCourses,
        presentToday,
        absentToday,
        recent: JSON.parse(JSON.stringify(recent)),
        perCourse,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}