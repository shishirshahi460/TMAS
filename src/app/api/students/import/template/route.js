import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Course from "@/models/Course";
import Session from "@/models/Session";
import { requireAuth } from "@/lib/auth";
import { getSessions } from "@/lib/sessions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    await getSessions();
    const [courses, sessions] = await Promise.all([
      Course.find().sort({ name: 1 }).select("name").lean(),
      Session.find().sort({ order: 1 }).select("name time").lean(),
    ]);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Students");
    ws.addRow(["Name", "LCID", "Phone", "Semester", "Faculty", "Courses", "Sessions"]);
    ws.addRow([
      "Sita Sharma",
      "LC1001",
      "9800000000",
      1,
      "Multimedia",
      courses[0]?.name || "Video Editing",
      sessions[0]?.name || "Morning Session 2",
    ]);
    ws.getRow(1).font = { bold: true };
    ws.columns.forEach((c) => (c.width = 22));

    const ref = wb.addWorksheet("Reference");
    ref.addRow(["Courses (use these names exactly)", "", "Sessions (use these names exactly)", "Time"]);
    ref.getRow(1).font = { bold: true };
    const n = Math.max(courses.length, sessions.length);
    for (let i = 0; i < n; i++) {
      ref.addRow([courses[i]?.name || "", "", sessions[i]?.name || "", sessions[i]?.time || ""]);
    }
    ref.addRow([]);
    ref.addRow(["Several courses or sessions in one cell: separate them with a comma."]);
    ref.columns.forEach((c) => (c.width = 34));

    const buffer = await wb.xlsx.writeBuffer();
    return new Response(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="students-template.xlsx"',
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not create the template" }, { status: 500 });
  }
}