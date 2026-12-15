import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import RequestModel from "@/models/Request";
import Notice from "@/models/Notice";
import { requireAdmin } from "@/lib/auth";

const STATUSES = ["Pending", "Approved", "Rejected"];

const notFound = () =>
  NextResponse.json({ success: false, error: "Request not found" }, { status: 404 });

export async function PUT(request, { params }) {
  const { error, session } = await requireAdmin("manage_requests");
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    const body = await request.json();

    const status = String(body.status || "");
    const reply = String(body.reply || "").trim();
    if (!STATUSES.includes(status)) {
      return NextResponse.json({ success: false, error: "Choose a status" }, { status: 400 });
    }
    if (reply.length > 1000) {
      return NextResponse.json({ success: false, error: "Reply is too long (max 1000)" }, { status: 400 });
    }

    await connectDB();
    const old = await RequestModel.findById(id).lean();
    if (!old) return notFound();

    await RequestModel.findByIdAndUpdate(id, { $set: { status, reply } });

    // Tell only this student, if something changed
    const changed = old.status !== status || (old.reply || "") !== reply;
    if (changed && (status !== "Pending" || reply)) {
      await Notice.create({
        title: status === "Pending" ? `Reply to your request: ${old.subject}` : `Your request was ${status.toLowerCase()}`,
        message: `${old.subject}${reply ? `\n\n${reply}` : ""}`.slice(0, 2000),
        audience: "selected",
        studentIds: [old.student],
        staffIds: [],
        createdBy: session.id,
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Could not update request" }, { status: 500 });
  }
}