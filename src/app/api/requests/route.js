import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import RequestModel from "@/models/Request";
import "@/models/Student";
import "@/models/Course";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const STATUSES = ["Pending", "Approved", "Rejected"];

export async function GET(request) {
  const { error } = await requireAdmin("manage_requests");
  if (error) return error;
  try {
    await connectDB();
    const status = new URL(request.url).searchParams.get("status");
    const filter = STATUSES.includes(status) ? { status } : {};

    const [list, pending] = await Promise.all([
      RequestModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(150)
        .populate({ path: "student", select: "name lcid semester course", populate: { path: "course", select: "name" } })
        .lean(),
      RequestModel.countDocuments({ status: "Pending" }),
    ]);

    return NextResponse.json({
      success: true,
      pending,
      data: list
        .filter((r) => r.student)
        .map((r) => ({
          _id: String(r._id),
          type: r.type,
          subject: r.subject,
          message: r.message,
          status: r.status,
          reply: r.reply || "",
          createdAt: r.createdAt,
          student: {
            name: r.student.name,
            lcid: r.student.lcid,
            course: r.student.course?.name || "",
          },
        })),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not load requests" }, { status: 500 });
  }
}