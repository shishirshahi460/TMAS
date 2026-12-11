import crypto from "crypto";
import Teacher from "@/models/Teacher";

export const STEP_MS = 30_000; // the QR code changes every 30 seconds
export const MAX_RUN_MIN = 60; // a QR session can run for at most 60 minutes
export const LATE_AFTER_MIN = 15;

export function newSecret() {
  return crypto.randomBytes(24).toString("hex");
}

export function currentSlot(now = Date.now()) {
  return Math.floor(now / STEP_MS);
}

export function tokenFor(secret, slot) {
  return crypto.createHmac("sha256", secret).update(String(slot)).digest("hex").slice(0, 16);
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Accepts the current and the previous 30-second window (covers slow scans)
export function verifyToken(secret, token, now = Date.now()) {
  const slot = currentSlot(now);
  return [slot, slot - 1].some((s) => safeEqual(tokenFor(secret, s), token || ""));
}

// Admin: any course. Teacher: only assigned courses.
export async function canManageCourse(session, courseId) {
  if (session.role === "admin") return true;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String).includes(String(courseId));
}

// Students of this session's shift (older records without a shift count as Morning)
export function shiftFilter(shift) {
  if (shift === "Day") return { shift: "Day" };
  if (shift === "Morning") return { shift: { $ne: "Day" } };
  return {};
}