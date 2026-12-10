import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import { requireStudent } from "@/lib/student-auth";
import { percentage } from "@/lib/attendance";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-\d{2}$/;

// Only the logged-in student's own records. There is no student id in the request.
export async function GET(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const sid = new mongoose.Types.ObjectId(student.id);
    const month = new URL(request.url).searchParams.get("month");

    // Per-month totals
    const agg = await Attendance.aggregate([
      { $match: { student: sid } },
      {
        $group: {
          _id: { m: { $substrBytes: ["$date", 0, 7] }, s: "$status" },
          n: { $sum: 1 },
        },
      },
    ]);

    const byMonth = {};
    for (const g of agg) {
      const m = g._id.m;
      byMonth[m] = byMonth[m] || { month: m, present: 0, late: 0, absent: 0 };
      byMonth[m][g._id.s.toLowerCase()] = g.n;
    }
    const months = Object.values(byMonth)
      .map((m) => {
        const total = m.present + m.late + m.absent;
        return { ...m, total, percent: percentage(m.present, m.late, total) };
      })
      .sort((a, b) => b.month.localeCompare(a.month));

    const sum = months.reduce(
      (a, m) => ({
        present: a.present + m.present,
        late: a.late + m.late,
        absent: a.absent + m.absent,
      }),
      { present: 0, late: 0, absent: 0 }
    );
    const total = sum.present + sum.late + sum.absent;

    const filter = { student: sid };
    if (month && MONTH_RE.test(month)) filter.date = { $regex: `^${month}` };

    const records = await Attendance.find(filter)
      .sort({ date: -1, session: 1 })
      .limit(200)
      .select("date session status")
      .lean();

    return NextResponse.json({
      success: true,
      overall: { ...sum, total, percent: percentage(sum.present, sum.late, total) },
      months,
      records: records.map((r) => ({
        _id: String(r._id),
        date: r.date,
        session: r.session,
        status: r.status,
      })),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not load attendance" },
      { status: 500 }
    );
  }
}