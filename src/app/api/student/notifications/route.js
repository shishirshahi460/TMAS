import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireStudent } from "@/lib/student-auth";
import { studentFilter, inboxList, inboxMarkRead } from "@/lib/notices";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const summary = new URL(request.url).searchParams.get("summary") === "1";
    const out = await inboxList(studentFilter(student), student.id, summary);
    return NextResponse.json({ success: true, ...out });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load notifications" }, { status: 500 });
  }
}

export async function PUT(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const ok = await inboxMarkRead(studentFilter(student), student.id, body);
    if (!ok) return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not update" }, { status: 500 });
  }
}