import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Routine from "@/models/Routine";
import Course from "@/models/Course";
import Session from "@/models/Session";
import Teacher from "@/models/Teacher";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { cleanDays } from "@/lib/schedule";
import { getSessions } from "@/lib/sessions";
import { syncCourseDays } from "@/lib/routine";

export const dynamic = "force-dynamic";

// Admins see every course; a teacher sees only the assigned courses.
export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    await getSessions(); // makes sure default sessions exist
    const filter = {};
    if (session.role !== "admin") {
      const t = await Teacher.findById(session.id).lean();
      filter.course = { $in: t?.courses || [] };
    }
    const list = await Routine.find(filter)
      .populate("course", "name")
      .populate("session", "name time shift order")
      .lean();

    const data = list
      .filter((r) => r.course && r.session)
      .map((r) => ({
        _id: String(r._id),
        day: r.day,
        note: r.note || "",
        course: { _id: String(r.course._id), name: r.course.name },
        session: {
          _id: String(r.session._id),
          name: r.session.name,
          time: r.session.time,
          shift: r.session.shift,
          order: r.session.order ?? 0,
        },
      }));
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load routine" }, { status: 500 });
  }
}

// Add one course for several days and sessions at once
export async function POST(request) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const body = await request.json();
    const days = cleanDays(body.days);
    const sessionIds = [...new Set((body.sessions || []).map(String))];
    const note = String(body.note || "").trim().slice(0, 200);

    if (!mongoose.isValidObjectId(body.course)) {
      return NextResponse.json({ success: false, error: "Select a course" }, { status: 400 });
    }
    if (days.length === 0) {
      return NextResponse.json({ success: false, error: "Select at least one day" }, { status: 400 });
    }
    if (sessionIds.length === 0 || !sessionIds.every((s) => mongoose.isValidObjectId(s))) {
      return NextResponse.json({ success: false, error: "Select at least one session" }, { status: 400 });
    }

    await connectDB();
    const [course, sessionCount] = await Promise.all([
      Course.findById(body.course).lean(),
      Session.countDocuments({ _id: { $in: sessionIds } }),
    ]);
    if (!course) return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    if (sessionCount !== sessionIds.length) {
      return NextResponse.json({ success: false, error: "Invalid session" }, { status: 400 });
    }

    const ops = [];
    for (const day of days) {
      for (const s of sessionIds) {
        ops.push({
          updateOne: {
            filter: { course: body.course, day, session: s },
            update: { $set: { note } },
            upsert: true,
          },
        });
      }
    }
    const result = await Routine.bulkWrite(ops);
    await syncCourseDays(body.course);

    return NextResponse.json({ success: true, created: result.upsertedCount }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not save routine" }, { status: 500 });
  }
}