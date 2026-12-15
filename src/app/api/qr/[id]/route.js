import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import QrSession from "@/models/QrSession";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import Session from "@/models/Session";
import { requireAuth } from "@/lib/auth";
import { STEP_MS, currentSlot, tokenFor, canManageCourse } from "@/lib/qr";
import { sessionStudentFilter } from "@/lib/studentSessions";

export const dynamic = "force-dynamic";

const notFound = () =>
  NextResponse.json({ success: false, error: "QR session not found" }, { status: 404 });

async function load(id, session) {
  if (!mongoose.isValidObjectId(id)) return null;
  const qr = await QrSession.findById(id).select("+secret");
  if (!qr) return null;
  if (!(await canManageCourse(session, qr.course))) return null;
  return qr;
}

// Current token + live scan count (polled by the QR screen)
export async function GET(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();
    const qr = await load(id, session);
    if (!qr) return notFound();

    const now = Date.now();
    if (qr.active && qr.expiresAt.getTime() <= now) {
      qr.active = false;
      await qr.save();
    }

    const sessionDef = await Session.findOne({ name: qr.session }).lean();
    const [scanned, total] = await Promise.all([
      Attendance.countDocuments({
        course: qr.course,
        date: qr.date,
        session: qr.session,
        source: "qr",
      }),
      Student.countDocuments({
        courses: qr.course,
        ...(sessionDef ? sessionStudentFilter(sessionDef.name, sessionDef.shift) : {}),
      }),
    ]);

    return NextResponse.json({
      success: true,
      active: qr.active,
      token: qr.active ? tokenFor(qr.secret, currentSlot(now)) : null,
      nextInMs: STEP_MS - (now % STEP_MS),
      stepMs: STEP_MS,
      expiresAt: qr.expiresAt,
      lateAfterMin: qr.lateAfterMin,
      date: qr.date,
      session: qr.session,
      scanned,
      total,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load QR session" }, { status: 500 });
  }
}

// Stop the QR session
export async function DELETE(request, { params }) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();
    const qr = await load(id, session);
    if (!qr) return notFound();
    qr.active = false;
    await qr.save();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not stop QR session" }, { status: 500 });
  }
}