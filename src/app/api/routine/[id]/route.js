import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Routine from "@/models/Routine";
import Session from "@/models/Session";
import Course from "@/models/Course";
import { requireAdmin } from "@/lib/auth";
import { syncCourseDays } from "@/lib/routine";

const notFound = () =>
  NextResponse.json({ success: false, error: "Routine entry not found" }, { status: 404 });

export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    const body = await request.json();
    const day = Number(body.day);

    if (!Number.isInteger(day) || day < 0 || day > 6) {
      return NextResponse.json({ success: false, error: "Invalid day" }, { status: 400 });
    }
    if (!mongoose.isValidObjectId(body.course) || !mongoose.isValidObjectId(body.session)) {
      return NextResponse.json({ success: false, error: "Select a course and session" }, { status: 400 });
    }

    await connectDB();
    const [course, session] = await Promise.all([
      Course.findById(body.course).lean(),
      Session.findById(body.session).lean(),
    ]);
    if (!course || !session) {
      return NextResponse.json({ success: false, error: "Invalid course or session" }, { status: 400 });
    }

    const old = await Routine.findById(id).lean();
    if (!old) return notFound();

    await Routine.findByIdAndUpdate(id, {
      $set: {
        course: body.course,
        day,
        session: body.session,
        note: String(body.note || "").trim().slice(0, 200),
      },
    });

    await syncCourseDays(body.course);
    if (String(old.course) !== String(body.course)) await syncCourseDays(old.course);

    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "This course already has that day and session" : "Could not update routine";
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    await connectDB();
    const old = await Routine.findByIdAndDelete(id).lean();
    if (!old) return notFound();
    await syncCourseDays(old.course);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not delete routine" }, { status: 500 });
  }
}