import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import Student from "@/models/Student";
import "@/models/Course";

export const STUDENT_COOKIE = "tmas_student";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  return new TextEncoder().encode(secret);
}

export async function signStudentToken(payload) {
  return new SignJWT({ ...payload, type: "student" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

async function verifyStudentToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.type === "student" ? payload : null;
  } catch {
    return null;
  }
}

const unauthorized = () =>
  Response.json({ success: false, error: "Unauthorized" }, { status: 401 });

// Verifies the cookie AND re-reads the student from the database on every request,
// so a deactivated student loses access immediately.
export async function requireStudent() {
  const store = await cookies();
  const token = store.get(STUDENT_COOKIE)?.value;
  const payload = token ? await verifyStudentToken(token) : null;
  if (!payload) return { error: unauthorized() };

  try {
    await connectDB();
    const s = await Student.findById(payload.id)
      .populate("course", "name")
      .lean();
    if (!s || !s.portalActive) return { error: unauthorized() };

    return {
      student: {
        id: String(s._id),
        name: s.name,
        lcid: s.lcid,
        phone: s.phone,
        semester: s.semester,
        faculty: s.faculty,
        shift: s.shift || "Morning",
        sessions: s.sessions || [],
        photo: s.photo || "",
        courseId: s.course ? String(s.course._id) : null,
        courseName: s.course?.name || "",
      },
    };
  } catch {
    return { error: unauthorized() };
  }
}