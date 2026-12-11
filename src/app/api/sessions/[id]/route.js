import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Session from "@/models/Session";
import Attendance from "@/models/Attendance";
import Routine from "@/models/Routine";
import { requireAdmin } from "@/lib/auth";

export async function PUT(request, { params }) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const s = await Session.findById(id);
    if (!s) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const newName = String(body.name || "").trim();
    if (newName && newName !== s.name) {
      const used = await Attendance.exists({ session: s.name });
      if (used) {
        return NextResponse.json(
          { success: false, error: "This session already has attendance records, so its name cannot be changed. You can still edit the time and shift." },
          { status: 400 }
        );
      }
      s.name = newName;
    }
    s.time = body.time;
    s.shift = body.shift;
    await s.save();

    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "A session with this name already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const { id } = await params;
    await connectDB();

    const s = await Session.findById(id);
    if (!s) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const used = await Attendance.countDocuments({ session: s.name });
    if (used > 0) {
      return NextResponse.json(
        { success: false, error: `Cannot delete: ${used} attendance record(s) use this session.` },
        { status: 400 }
      );
    }

    const inRoutine = await Routine.countDocuments({ session: id });
    if (inRoutine > 0) {
      return NextResponse.json(
        { success: false, error: `Cannot delete: ${inRoutine} routine entr${inRoutine === 1 ? "y uses" : "ies use"} this session. Remove them from Routine first.` },
        { status: 400 }
      );
    }

    await Session.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}