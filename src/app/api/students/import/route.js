import { NextResponse } from "next/server";
import { Readable } from "node:stream";
import ExcelJS from "exceljs";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import Course from "@/models/Course";
import Session from "@/models/Session";
import Teacher from "@/models/Teacher";
import { requireAuth } from "@/lib/auth";
import { getSessions } from "@/lib/sessions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ROWS = 500;
const MAX_BYTES = 2 * 1024 * 1024;

const HEADERS = {
  name: ["name", "fullname", "studentname"],
  lcid: ["lcid", "studentid", "id"],
  phone: ["phone", "phonenumber", "mobile", "contact"],
  semester: ["semester", "sem"],
  faculty: ["faculty", "program", "programme"],
  courses: ["courses", "course"],
  sessions: ["sessions", "session"],
};

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function cellText(v) {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if (v.richText) return v.richText.map((t) => t.text).join("").trim();
    if (v.text !== undefined) return String(v.text).trim();
    if (v.result !== undefined) return String(v.result).trim();
    return "";
  }
  return String(v).trim();
}

async function readRows(file) {
  const buf = Buffer.from(await file.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  const fileName = (file.name || "").toLowerCase();
  let ws;
  if (fileName.endsWith(".csv")) {
    ws = await wb.csv.read(Readable.from([buf]));
  } else if (fileName.endsWith(".xlsx")) {
    await wb.xlsx.load(buf);
    ws = wb.worksheets[0];
  } else {
    throw new Error("Upload an .xlsx or .csv file");
  }
  if (!ws) throw new Error("The file has no data");

  // Map columns by header name
  const colOf = {};
  ws.getRow(1).eachCell((cell, col) => {
    const h = norm(cellText(cell.value));
    for (const [field, names] of Object.entries(HEADERS)) {
      if (names.includes(h) && !colOf[field]) colOf[field] = col;
    }
  });
  const missing = Object.keys(HEADERS).filter((f) => !colOf[f]);
  if (missing.length) {
    throw new Error(`Missing column(s): ${missing.join(", ")}. Download the template to see the format.`);
  }

  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const item = { row: n };
    for (const f of Object.keys(HEADERS)) item[f] = cellText(row.getCell(colOf[f]).value);
    if (Object.keys(HEADERS).every((f) => !item[f])) return; // blank line
    rows.push(item);
  });
  return rows;
}

const splitList = (s) =>
  String(s || "").split(/[,;|]/).map((x) => x.trim()).filter(Boolean);

export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const mode = form.get("mode") === "import" ? "import" : "preview";

    if (!file || typeof file === "string") {
      return NextResponse.json({ success: false, error: "Choose a file" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "File is too large (max 2 MB)" }, { status: 400 });
    }

    let rows;
    try {
      rows = await readRows(file);
    } catch (e) {
      return NextResponse.json({ success: false, error: e.message || "Could not read the file" }, { status: 400 });
    }
    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: "The file has no student rows" }, { status: 400 });
    }
    if (rows.length > MAX_ROWS) {
      return NextResponse.json({ success: false, error: `Too many rows (max ${MAX_ROWS})` }, { status: 400 });
    }

    await connectDB();
    await getSessions();

    let allowed = null; // null = every course
    if (session.role !== "admin") {
      const t = await Teacher.findById(session.id).lean();
      allowed = (t?.courses || []).map(String);
    }

    const [courses, sessions, existing] = await Promise.all([
      Course.find().select("name").lean(),
      Session.find().select("name shift").lean(),
      Student.find({ lcid: { $in: rows.map((r) => r.lcid.toUpperCase()).filter(Boolean) } }).select("lcid").lean(),
    ]);
    const courseBy = Object.fromEntries(courses.map((c) => [c.name.toLowerCase(), c]));
    const sessionBy = Object.fromEntries(sessions.map((s) => [s.name.toLowerCase(), s]));
    const taken = new Set(existing.map((s) => s.lcid));
    const seen = new Set();

    const results = rows.map((r) => {
      const errors = [];
      const name = r.name;
      const lcid = r.lcid.toUpperCase();
      const semester = Number(r.semester);

      if (name.length < 2) errors.push("Name is required");
      if (!lcid) errors.push("LCID is required");
      else if (taken.has(lcid)) errors.push("LCID already exists");
      else if (seen.has(lcid)) errors.push("LCID is repeated in the file");
      if (lcid) seen.add(lcid);
      if (r.phone.length < 5) errors.push("Phone is required");
      if (!Number.isInteger(semester) || semester < 1 || semester > 12) errors.push("Semester must be 1 to 12");
      if (!r.faculty) errors.push("Faculty is required");

      const cNames = splitList(r.courses);
      const cDocs = [];
      if (cNames.length === 0) errors.push("Course is required");
      for (const n of cNames) {
        const c = courseBy[n.toLowerCase()];
        if (!c) errors.push(`Unknown course: ${n}`);
        else if (allowed && !allowed.includes(String(c._id))) errors.push(`Not your course: ${n}`);
        else cDocs.push(c);
      }

      const sNames = splitList(r.sessions);
      const sDocs = [];
      if (sNames.length === 0) errors.push("Session is required");
      for (const n of sNames) {
        const s = sessionBy[n.toLowerCase()];
        if (!s) errors.push(`Unknown session: ${n}`);
        else sDocs.push(s);
      }

      return {
        row: r.row,
        name,
        lcid,
        phone: r.phone,
        semester,
        faculty: r.faculty,
        courses: [...new Set(cDocs.map((c) => c.name))],
        sessions: [...new Set(sDocs.map((s) => s.name))],
        courseIds: [...new Set(cDocs.map((c) => String(c._id)))],
        shift: sDocs.length > 0 && sDocs.every((s) => s.shift === "Morning") ? "Morning" : "Day",
        errors,
      };
    });

    const valid = results.filter((r) => r.errors.length === 0);

    let imported = 0;
    if (mode === "import") {
      for (const r of valid) {
        try {
          await Student.create({
            name: r.name,
            lcid: r.lcid,
            phone: r.phone,
            semester: r.semester,
            faculty: r.faculty,
            course: r.courseIds[0],
            courses: r.courseIds,
            sessions: r.sessions,
            shift: r.shift,
          });
          imported++;
        } catch (e) {
          // Someone else added the same LCID a moment ago
          r.errors.push(e.code === 11000 ? "LCID already exists" : "Could not save this row");
        }
      }
    }

    return NextResponse.json({
      success: true,
      mode,
      total: results.length,
      valid: results.filter((r) => r.errors.length === 0).length,
      imported,
      skipped: results.length - (mode === "import" ? imported : valid.length),
      rows: results.map(({ courseIds, shift, ...rest }) => rest),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not process the file" }, { status: 500 });
  }
}