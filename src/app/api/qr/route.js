import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import QrSession from "@/models/QrSession";
import Course from "@/models/Course";
import Session from "@/models/Session";
import { requireAuth } from "@/lib/auth";
import { todayString } from "@/lib/date";
import { getSessions } from "@/lib/sessions";
import { isClassDay, formatDays, WEEKDAYS, weekdayOf } from "@/lib/schedule";
import { newSecret, canManageCourse, MAX_RUN_MIN, LATE_AFTER_MIN } from "@/lib/qr";
import { classException } from "@/lib/autoAttendance";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { course, session: sessionName } = await request.json();
    if (!mongoose.isValidObjectId(course) || !sessionName) {
      return NextResponse.json(
        { success: false, error: "Course and session are required" },
        { status: 400 }
      );
    }

    await connectDB();

    if (!(await canManageCourse(session, course))) {
      return NextResponse.json(
        { success: false, error: "You are not assigned to this course" },
        { status: 403 }
      );
    }

    await getSessions();
    const sessionDef = await Session.findOne({ name: sessionName }).lean();
    if (!sessionDef) {
      return NextResponse.json({ success: false, error: "Invalid class session" }, { status: 400 });
    }

    const courseDoc = await Course.findById(course).lean();
    if (!courseDoc) {
      return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    const date = todayString(); // QR attendance is only for today

    const exc = await classException(course, date, sessionName);
    if (exc?.type === "cancelled") {
      return NextResponse.json({ success: false, error: "This class is cancelled today." }, { status: 400 });
    }
    if (exc?.type !== "extra" && !isClassDay(courseDoc.scheduleDays, date)) {
      return NextResponse.json(
        {
          success: false,
          error: `${courseDoc.name} has no class on ${WEEKDAYS[weekdayOf(date)].long}. Class days: ${formatDays(courseDoc.scheduleDays)}.`,
        },
        { status: 400 }
      );
    }

    // Only one live QR per class: stop any earlier one
    await QrSession.updateMany(
      { course, date, session: sessionName, active: true },
      { $set: { active: false } }
    );

    const qr = await QrSession.create({
      course,
      teacher: session.id,
      date,
      session: sessionName,
      secret: newSecret(),
      expiresAt: new Date(Date.now() + MAX_RUN_MIN * 60_000),
      lateAfterMin: LATE_AFTER_MIN,
    });

    return NextResponse.json({ success: true, id: String(qr._id) }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not start QR attendance" }, { status: 500 });
  }
}