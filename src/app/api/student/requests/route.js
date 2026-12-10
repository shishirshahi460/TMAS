import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import RequestModel from "@/models/Request";
import { requireStudent } from "@/lib/student-auth";

export const dynamic = "force-dynamic";

const TYPES = ["Leave", "Attendance correction", "Other"];
const MAX_PENDING = 10;

// Always the logged-in student's own requests. No student id in the request.
export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    await connectDB();
    const list = await RequestModel.find({ student: student.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return NextResponse.json({
      success: true,
      data: list.map((r) => ({
        _id: String(r._id),
        type: r.type,
        subject: r.subject,
        message: r.message,
        status: r.status,
        reply: r.reply || "",
        createdAt: r.createdAt,
      })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load requests" }, { status: 500 });
  }
}

export async function POST(request) {
  const { error, student } = await requireStudent();
  if (error) return error;
  try {
    const body = await request.json();
    const type = String(body.type || "");
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();

    if (!TYPES.includes(type)) {
      return NextResponse.json({ success: false, error: "Choose a request type" }, { status: 400 });
    }
    if (subject.length < 3 || subject.length > 120) {
      return NextResponse.json(
        { success: false, error: "Subject must be 3 to 120 characters" },
        { status: 400 }
      );
    }
    if (message.length < 5 || message.length > 1000) {
      return NextResponse.json(
        { success: false, error: "Message must be 5 to 1000 characters" },
        { status: 400 }
      );
    }

    await connectDB();
    const pending = await RequestModel.countDocuments({ student: student.id, status: "Pending" });
    if (pending >= MAX_PENDING) {
      return NextResponse.json(
        { success: false, error: "You have too many pending requests. Please wait for a reply." },
        { status: 400 }
      );
    }

    // status is always "Pending"; a student can never set status or reply
    await RequestModel.create({ student: student.id, type, subject, message });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Could not submit request" }, { status: 500 });
  }
}