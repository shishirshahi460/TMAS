import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { buildReport, ReportError } from "@/lib/reports";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    await connectDB();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const report = await buildReport(params, session);

    const wb = new ExcelJS.Workbook();
    wb.creator = "TMAS";
    const ws = wb.addWorksheet("Report");

    ws.addRow([report.title]).font = { bold: true, size: 14 };
    ws.addRow([report.subtitle]);
    ws.addRow([]);
    for (const s of report.summary) {
      const row = ws.addRow([s.label, s.value]);
      row.getCell(1).font = { bold: true };
    }
    ws.addRow([]);

    const header = ws.addRow(report.columns.map((c) => c.header));
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF000000" } };
    });

    for (const r of report.rows) {
      ws.addRow(report.columns.map((c) => r[c.key] ?? ""));
    }

    ws.getColumn(1).width = 34;
    for (let i = 2; i <= Math.max(report.columns.length, 2); i++) {
      ws.getColumn(i).width = 18;
    }

    const buffer = await wb.xlsx.writeBuffer();

    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${report.filename}.xlsx"`,
      },
    });
  } catch (e) {
    const status = e instanceof ReportError ? e.status : 500;
    return NextResponse.json({ success: false, error: e.message }, { status });
  }
}