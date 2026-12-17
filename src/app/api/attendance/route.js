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
import { classException } from "@/lib/autoAttendance";

export const dynamic = "force-dynamic";

const STATUSES = ["Present", "Absent", "Late"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function canManageCourse(session, courseId) {
  if (session.role === "admin") return true;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String).includes(String(courseId));
}

// Students of a course that attend this session (by shift)
function studentFilter(course, sessionDef) {
  if (!sessionDef) return { courses: course };
  return { courses: course, ...sessionStudentFilter(sessionDef.name, sessionDef.shift) };
}

// Load students of a course together with any attendance already saved for that session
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

    await getSessions(); // makes sure default sessions exist
    const sessionDef = await Session.findOne({ name: sessionName }).lean();

    const records = await Attendance.find({ course, date, session: sessionName })
      .populate("teacher", "name")
      .lean();

    // Show the session's shift students, plus anyone who already has a record here
    const recordedIds = records.map((r) => r.student);
    const students = await Student.find({
      $or: [studentFilter(course, sessionDef), { _id: { $in: recordedIds } }],
    })
      .sort({ name: 1 })
      .lean();

    const byStudent = Object.fromEntries(records.map((r) => [String(r.student), r]));

    const data = students.map((s) => {
      const r = byStudent[String(s._id)];
      return {
        _id: String(s._id),
        name: s.name,
        lcid: s.lcid,
        status: r?.status || null,
      };
    });

    const recordedBy = records[0]?.teacher?.name || null;

    return NextResponse.json({
      success: true,
      data,
      alreadyRecorded: records.length > 0,
      recordedBy,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

// Save (or correct) attendance for one class session
export async function POST(request) {
  const { error, session } = await requireAuth();
  if (error) return error;
  try {
    const { course, date, session: sessionName, records } = await request.json();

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
    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { success: false, error: "No attendance records to save" },
        { status: 400 }
      );
    }
    for (const r of records) {
      if (!mongoose.isValidObjectId(r.student) || !STATUSES.includes(r.status)) {
        return NextResponse.json(
          { success: false, error: "Invalid attendance data" },
          { status: 400 }
        );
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
    await getSessions(); // makes sure default sessions exist
    const sessionDef = await Session.findOne({ name: sessionTrim }).lean();
    if (!sessionDef) {
      return NextResponse.json(
        { success: false, error: "Invalid class session" },
        { status: 400 }
      );
    }

    // The course must have class on this weekday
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

    // Every student must belong to this course and this session's shift
    const ids = [...new Set(records.map((r) => String(r.student)))];
    const valid = await Student.countDocuments({
      _id: { $in: ids },
      ...studentFilter(course, sessionDef),
    });
    if (valid !== ids.length) {
      return NextResponse.json(
        { success: false, error: "Some students do not belong to this course or session" },
        { status: 400 }
      );
    }

    // Upsert: creates a new record, or corrects the existing one (never a duplicate)
    const ops = records.map((r) => ({
      updateOne: {
        filter: { student: r.student, course, date, session: sessionTrim },
        update: { $set: { status: r.status, teacher: session.id } },
        upsert: true,
      },
    }));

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