import Session from "@/models/Session";
import { getSessions } from "@/lib/sessions";

// Validates chosen session names. Returns { sessions, shift } or { error }.
export async function resolveSessions(names) {
  const list = [...new Set((Array.isArray(names) ? names : []).map((n) => String(n).trim()))].filter(Boolean);
  if (list.length === 0) return { error: "Select at least one session" };

  await getSessions();
  const found = await Session.find({ name: { $in: list } }).lean();
  if (found.length !== list.length) return { error: "Invalid session selected" };

  const allMorning = found.every((s) => s.shift === "Morning");
  return { sessions: list, shift: allMorning ? "Morning" : "Day" };
}

// Mongo filter: students who attend this session.
// Older students without a sessions list fall back to their shift.
export function sessionStudentFilter(sessionName, sessionShift) {
  const legacy = { $or: [{ sessions: { $exists: false } }, { sessions: { $size: 0 } }] };
  const byShift =
    sessionShift === "Day" ? { shift: "Day" } : sessionShift === "Morning" ? { shift: { $ne: "Day" } } : {};
  return { $or: [{ sessions: sessionName }, { $and: [legacy, byShift] }] };
}

// Same rule for one student object
export function studentAttends(student, sessionName, sessionShift) {
  if (student.sessions && student.sessions.length > 0) return student.sessions.includes(sessionName);
  const myShift = student.shift === "Day" ? "Day" : "Morning";
  return !sessionShift || sessionShift === myShift;
}