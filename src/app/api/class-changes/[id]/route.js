import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import ClassException from "@/models/ClassException";
import ClassRun from "@/models/ClassRun";
import Attendance from "@/models/Attendance";
import { requireAdmin } from "@/lib/auth";

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    await connectDB();
    const ex = await ClassException.findByIdAndDelete(id).lean();
    if (!ex) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const filter = { course: ex.course, date: ex.date, session: ex.session };
    // Removing an extra class also removes the automatic absences it created
    if (ex.type === "extra") await Attendance.deleteMany({ ...filter, source: "auto" });
    // Removing a cancellation makes the class count again (processed on the next catch-up)
    await ClassRun.deleteOne(filter);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not remove the change" }, { status: 500 });
  }
}