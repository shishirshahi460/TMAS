import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import QrSession from "@/models/QrSession";
import Attendance from "@/models/Attendance";
import Session from "@/models/Session";
import { requireStudent } from "@/lib/student-auth";
import { verifyToken } from "@/lib/qr";
import { studentAttends } from "@/lib/studentSessions";
import { nowNepal } from "@/lib/date";
import { endMinutes } from "@/lib/autoAttendance";

export const dynamic = "force-dynamic";

const fail = (error, status = 400) =>
  NextResponse.json({ success: false, error }, { status });

// The student is always the logged-in student. There is no student id in the request.
export async function POST(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    const { q, t } = await request.json();
    if (!mongoose.isValidObjectId(q) || !t) return fail("Invalid QR code");

    await connectDB();
    const qr = await QrSession.findById(q).select("+secret");
    const now = Date.now();

    if (!qr || !qr.active || qr.expiresAt.getTime() <= now) {
      return fail("This QR attendance has ended.");
    }
    if (!verifyToken(qr.secret, t, now)) {
      return fail("This QR code has expired. Scan the code that is showing on the screen now.");
    }
    if (!student.courseIds.includes(String(qr.course))) {
      return fail("This class is not for your course.", 403);
    }

    const sessionDef = await Session.findOne({ name: qr.session }).lean();

    const nowN = nowNepal();
    if (qr.date !== nowN.date || nowN.minutes >= endMinutes(sessionDef?.time)) {
      return fail("The attendance period for this class has ended.");
    }

    if (!studentAttends(student, qr.session, sessionDef?.shift)) {
      return fail("You are not registered for this session.", 403);
    }

    const filter = {
      student: student.id,
      course: qr.course,
      date: qr.date,
      session: qr.session,
    };

    const minutes = (now - qr.startedAt.getTime()) / 60_000;
    const status = minutes > qr.lateAfterMin ? "Late" : "Present";

    // Same record the teacher's checkbox uses. Present, Late and manual marks are kept;
    // only a missing or automatic-Absent record is turned into attended.
    let existing = await Attendance.findOne(filter).lean();
    if (existing && existing.status !== "Absent") {
      return NextResponse.json({
        success: true, already: true, status: existing.status, session: qr.session, date: qr.date,
      });
    }
    if (existing && existing.source === "manual") {
      // A teacher deliberately marked this student Absent: a scan does not override it
      return NextResponse.json({
        success: true, already: true, status: "Absent", session: qr.session, date: qr.date,
      });
    }

    try {
      await Attendance.updateOne(
        { ...filter, $or: [{ status: "Absent", source: "auto" }, { status: { $exists: false } }] },
        { $set: { status, source: "qr", teacher: qr.teacher } },
        { upsert: true }
      );
    } catch (e) {
      if (e.code !== 11000) throw e; // a double scan at the same instant is fine
    }

    existing = await Attendance.findOne(filter).lean();
    return NextResponse.json({
      success: true,
      already: false,
      status: existing?.status || status,
      session: qr.session,
      date: qr.date,
    });
  } catch {
    return fail("Could not record attendance. Please try again.", 500);
  }
}