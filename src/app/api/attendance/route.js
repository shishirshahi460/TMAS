import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Course from "@/models/Course";
import Session from "@/models/Session";
import { requireAuth } from "@/lib/auth";
import { todayString } from "@/lib/date";
import { getSessions } from "@/lib/sessions";
import { isClassDay, formatDays, WEEKDAYS, weekdayOf } from "@/lib/schedule";
import { sessionStudentFilter } from "@/lib/studentSessions";
import { classException, catchUp } from "@/lib/autoAttendance";
import { percentage } from "@/lib/attendance";

export const dynamic = "force-dynamic";

const STATUSES = ["Present", "Absent", "Late"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const EDIT_DAYS = 3; // teachers can edit a class for this many days after its date

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Admins can always edit. Teachers only inside the time frame.
function canEditDate(session, date) {
  return session.role === "admin" || todayString() <= addDays(date, EDIT_DAYS);
}

async function canManageCourse(session, courseId) {
  if (session.role === "admin") return true;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String).includes(String(courseId));
}

function studentFilter(course, sessionDef) {
  if (!sessionDef) return { courses: course };
  return { courses: course, ...sessionStudentFilter(sessionDef.name, sessionDef.shift) };
}

// Students of a class with the status already saved for it (QR scans appear here too)
export async function GET(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course");
    const date = searchParams.get("date");
    const sessionName = searchParams.get("session");

    if (!mongoose.isValidObjectId(course) || !DATE_RE.test(date || "") || !sessionName) {
      return NextResponse.json(
        { success: false, error: "Course, date and session are required" },
        { status: 400 }
      );
    }

    await connectDB();

    if (!(await canManageCourse(session, course))) {
      return NextResponse.json(
        { success: false, error: "You are not assigned to this course" },
        { status: 403 }
      );
    }

    await catchUp();
    await getSessions();
    const sessionDef = await Session.findOne({ name: sessionName }).lean();

    const records = await Attendance.find({ course, date, session: sessionName })
      .populate("teacher", "name")
      .lean();

    const recordedIds = records.map((r) => r.student);
    const students = await Student.find({
      $or: [studentFilter(course, sessionDef), { _id: { $in: recordedIds } }],
    })
      .select("name lcid")
      .sort({ name: 1 })
      .lean();

    const byStudent = Object.fromEntries(records.map((r) => [String(r.student), r]));

    // Overall attendance % of each student in this course (all classes, absent included)
    const agg = await Attendance.aggregate([
      {
        $match: {
          course: new mongoose.Types.ObjectId(course),
          student: { $in: students.map((s) => s._id) },
        },
      },
      { $group: { _id: { s: "$student", st: "$status" }, n: { $sum: 1 } } },
    ]);
    const tally = {};
    for (const g of agg) {
      const k = String(g._id.s);
      tally[k] = tally[k] || { present: 0, late: 0, absent: 0 };
      tally[k][g._id.st.toLowerCase()] = g.n;
    }

    const data = students.map((s) => {
      const r = byStudent[String(s._id)];
      const t = tally[String(s._id)] || { present: 0, late: 0, absent: 0 };
      return {
        _id: String(s._id),
        name: s.name,
        lcid: s.lcid,
        status: r?.status || null,
        source: r?.source || null,
        overall: percentage(t.present, t.late, t.present + t.late + t.absent),
      };
    });

    return NextResponse.json({
      success: true,
      data,
      editable: canEditDate(session, date),
      editDays: EDIT_DAYS,
      alreadyRecorded: records.length > 0,
      recordedBy: records.find((r) => r.teacher)?.teacher?.name || null,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

// Saves attendance. Two modes:
//  - { course, date, session, student, present }  one checkbox click
//  - { course, date, session, records: [...] }    bulk save
export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const body = await request.json();
    const { course, date, session: sessionName } = body;

    if (!mongoose.isValidObjectId(course) || !DATE_RE.test(date || "") || !sessionName?.trim()) {
      return NextResponse.json(
        { success: false, error: "Course, date and session are required" },
        { status: 400 }
      );
    }
    if (date > todayString()) {
      return NextResponse.json(
        { success: false, error: "You cannot record attendance for a future date" },
        { status: 400 }
      );
    }
    if (!canEditDate(session, date)) {
      return NextResponse.json(
        {
          success: false,
          error: `The editable time frame (${EDIT_DAYS} days) for this attendance has passed. Please contact the administration.`,
        },
        { status: 403 }
      );
    }

    // Normalise both modes into one list of { student, status }
    let records;
    if (body.student !== undefined) {
      if (!mongoose.isValidObjectId(body.student) || typeof body.present !== "boolean") {
        return NextResponse.json({ success: false, error: "Invalid attendance data" }, { status: 400 });
      }
      records = [{ student: body.student, status: body.present ? "Present" : "Absent" }];
    } else {
      records = body.records;
      if (!Array.isArray(records) || records.length === 0) {
        return NextResponse.json({ success: false, error: "No attendance records to save" }, { status: 400 });
      }
      for (const r of records) {
        if (!mongoose.isValidObjectId(r.student) || !STATUSES.includes(r.status)) {
          return NextResponse.json({ success: false, error: "Invalid attendance data" }, { status: 400 });
        }
      }
    }

    await connectDB();

    if (!(await canManageCourse(session, course))) {
      return NextResponse.json(
        { success: false, error: "You are not assigned to this course" },
        { status: 403 }
      );
    }

    const sessionTrim = sessionName.trim();
    await getSessions();
    const sessionDef = await Session.findOne({ name: sessionTrim }).lean();
    if (!sessionDef) {
      return NextResponse.json({ success: false, error: "Invalid class session" }, { status: 400 });
    }

    const courseDoc = await Course.findById(course).lean();
    if (!courseDoc) {
      return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    const exc = await classException(course, date, sessionTrim);
    if (exc?.type === "cancelled") {
      return NextResponse.json(
        { success: false, error: "This class is cancelled. Remove the cancellation in Class Changes to record attendance." },
        { status: 400 }
      );
    }
    if (exc?.type !== "extra" && !isClassDay(courseDoc.scheduleDays, date)) {
      return NextResponse.json(
        {
          success: false,
          error: `${courseDoc.name} has no class on ${WEEKDAYS[weekdayOf(date)].long}. Class days: ${formatDays(courseDoc.scheduleDays)}.`,
        },
        { status: 400 }
      );
    }

    // Every student must belong to this course and session
    const ids = [...new Set(records.map((r) => String(r.student)))];
    const valid = await Student.countDocuments({ _id: { $in: ids }, ...studentFilter(course, sessionDef) });
    if (valid !== ids.length) {
      return NextResponse.json(
        { success: false, error: "Some students do not belong to this course or session" },
        { status: 400 }
      );
    }

    // One record per student per class. A checkbox tick on an already-attended student
    // (Present or Late from a QR scan) keeps the existing record instead of rewriting it.
    const ops = records.map((r) => {
      const filter = { student: r.student, course, date, session: sessionTrim };
      if (r.status === "Present" && body.student !== undefined) {
        return {
          updateOne: {
            filter,
            update: [
              {
                $set: {
                  status: { $cond: [{ $in: ["$status", ["Present", "Late"]] }, "$status", "Present"] },
                  teacher: session.id,
                  source: { $ifNull: ["$source", "manual"] },
                },
              },
            ],
            upsert: true,
          },
        };
      }
      return {
        updateOne: {
          filter,
          update: { $set: { status: r.status, teacher: session.id, source: "manual" } },
          upsert: true,
        },
      };
    });

    const result = await Attendance.bulkWrite(ops);

    return NextResponse.json({
      success: true,
      created: result.upsertedCount,
      updated: result.modifiedCount,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}