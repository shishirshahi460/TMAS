import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import Course from "@/models/Course";
import Teacher from "@/models/Teacher";
import { requireAuth } from "@/lib/auth";
import { percentage } from "@/lib/attendance";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const oid = (id) => new mongoose.Types.ObjectId(id);

export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    let allowed = null;
    if (session.role !== "admin") {
      const t = await Teacher.findById(session.id).lean();
      allowed = (t?.courses || []).map(String);
    }

    const match = {};
    if (course) {
      if (!mongoose.isValidObjectId(course)) {
        return NextResponse.json({ success: false, error: "Invalid course" }, { status: 400 });
      }
      if (allowed && !allowed.includes(course)) {
        return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
      }
      match.course = oid(course);
    } else if (allowed) {
      match.course = { $in: allowed.map(oid) };
    }

    if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
      return NextResponse.json({ success: false, error: "Invalid date" }, { status: 400 });
    }
    if (from || to) {
      match.date = { $gte: from || "0000-00-00", $lte: to || "9999-12-31" };
    }

    const sessions = await Attendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: { course: "$course", date: "$date", session: "$session" },
          present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ["$status", "Late"] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ["$status", "Absent"] }, 1, 0] } },
          teacher: { $last: "$teacher" },
        },
      },
      { $sort: { "_id.date": -1, "_id.session": 1 } },
      { $limit: 200 },
    ]);

    const [courses, teachers] = await Promise.all([
      Course.find().select("name").lean(),
      Teacher.find().select("name").lean(),
    ]);
    const courseName = Object.fromEntries(courses.map((c) => [String(c._id), c.name]));
    const teacherName = Object.fromEntries(teachers.map((t) => [String(t._id), t.name]));

    const data = sessions.map((s) => {
      const total = s.present + s.late + s.absent;
      return {
        courseId: String(s._id.course),
        course: courseName[String(s._id.course)] || "",
        date: s._id.date,
        session: s._id.session,
        present: s.present,
        late: s.late,
        absent: s.absent,
        total,
        percent: percentage(s.present, s.late, total),
        recordedBy: teacherName[String(s.teacher)] || "",
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}