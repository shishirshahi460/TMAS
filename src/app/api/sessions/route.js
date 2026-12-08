import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Session from "@/models/Session";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { getSessions } from "@/lib/sessions";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    return NextResponse.json({ success: true, data: await getSessions() });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin("manage_timetable");
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    await getSessions(); // make sure defaults exist first
    const count = await Session.countDocuments();
    const created = await Session.create({
      name: body.name,
      time: body.time,
      shift: body.shift,
      order: count,
    });
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (e) {
    const msg = e.code === 11000 ? "A session with this name already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}