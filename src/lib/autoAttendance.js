import Routine from "@/models/Routine";
import Session from "@/models/Session";
import Student from "@/models/Student";
import Attendance from "@/models/Attendance";
import ClassRun from "@/models/ClassRun";
import ClassException from "@/models/ClassException";
import { weekdayOf } from "@/lib/schedule";
import { nowNepal, todayString } from "@/lib/date";
import { sessionStudentFilter } from "@/lib/studentSessions";

const MAX_PER_RUN = 300;
let lastRun = 0;

// "9:30 AM – 11:30 AM" -> minutes since midnight of the END time (1440 if unreadable)
export function endMinutes(timeText) {
  const m = String(timeText || "").match(
    /(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–—-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i
  );
  if (!m) return 1440;
  let h = Number(m[4]) % 12;
  if (m[6].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[5]);
}

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// First date the automatic rule applies to. Set AUTO_ABSENT_FROM=YYYY-MM-DD to backfill.
function startDate() {
  const env = process.env.AUTO_ABSENT_FROM;
  if (env && /^\d{4}-\d{2}-\d{2}$/.test(env)) return env;
  return addDays(todayString(), -1);
}

const key = (c, d, s) => `${c}|${d}|${s}`;

// Every class that was scheduled and has already ended
async function endedOccurrences(from, today, nowMin) {
  const [routines, sessions, exceptions] = await Promise.all([
    Routine.find().lean(),
    Session.find().lean(),
    ClassException.find({ date: { $gte: from, $lte: today } }).lean(),
  ]);
  const byId = Object.fromEntries(sessions.map((s) => [String(s._id), s]));
  const byName = Object.fromEntries(sessions.map((s) => [s.name, s]));
  const cancelled = new Set(
    exceptions.filter((e) => e.type === "cancelled").map((e) => key(e.course, e.date, e.session))
  );

  const map = new Map();
  const add = (course, date, s) => {
    const k = key(course, date, s.name);
    if (!cancelled.has(k)) map.set(k, { course: String(course), date, session: s.name, shift: s.shift, time: s.time });
  };

  for (let d = from; d <= today; d = addDays(d, 1)) {
    const wd = weekdayOf(d);
    for (const r of routines) {
      if (r.day !== wd) continue;
      const s = byId[String(r.session)];
      if (s) add(r.course, d, s);
    }
  }
  for (const e of exceptions) {
    if (e.type !== "extra") continue;
    const s = byName[e.session];
    if (s) add(e.course, e.date, s);
  }

  return [...map.values()].filter((o) => o.date < today || endMinutes(o.time) <= nowMin);
}

// Inserts Absent for every enrolled student that has no record. Never overwrites.
async function markAbsent(o) {
  const students = await Student.find({
    courses: o.course,
    createdAt: { $lte: new Date(`${o.date}T23:59:59+05:45`) },
    ...sessionStudentFilter(o.session, o.shift),
  })
    .select("_id")
    .lean();
  if (students.length === 0) return 0;

  const res = await Attendance.bulkWrite(
    students.map((s) => ({
      updateOne: {
        filter: { student: s._id, course: o.course, date: o.date, session: o.session },
        update: { $setOnInsert: { status: "Absent", source: "auto" } },
        upsert: true,
      },
    })),
    { ordered: false }
  );
  return res.upsertedCount || 0;
}

// Finalizes every ended class that has not been processed yet. Safe to call often.
export async function catchUp({ force = false } = {}) {
  if (!force && Date.now() - lastRun < 60_000) return { processed: 0, marked: 0 };
  lastRun = Date.now();

  const { date: today, minutes } = nowNepal();
  const from = startDate();
  const occ = await endedOccurrences(from, today, minutes);
  if (occ.length === 0) return { processed: 0, marked: 0 };

  const runs = await ClassRun.find({ date: { $gte: from, $lte: today } })
    .select("course date session")
    .lean();
  const done = new Set(runs.map((r) => key(r.course, r.date, r.session)));
  const todo = occ.filter((o) => !done.has(key(o.course, o.date, o.session))).slice(0, MAX_PER_RUN);

  let marked = 0;
  for (const o of todo) {
    try {
      await ClassRun.create({ course: o.course, date: o.date, session: o.session });
    } catch (e) {
      if (e.code === 11000) continue; // another request is handling it
      throw e;
    }
    try {
      marked += await markAbsent(o);
    } catch (e) {
      await ClassRun.deleteOne({ course: o.course, date: o.date, session: o.session });
      throw e;
    }
  }
  return { processed: todo.length, marked };
}

export function classException(course, date, session) {
  return ClassException.findOne({ course, date, session }).lean();
}