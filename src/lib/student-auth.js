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

// Verifies the cookie AND re-reads the student from the database on every request.
export async function requireStudent() {
  const store = await cookies();
  const token = store.get(STUDENT_COOKIE)?.value;
  const payload = token ? await verifyStudentToken(token) : null;
  if (!payload) return { error: unauthorized() };

  try {
    await connectDB();
    const s = await Student.findById(payload.id)
      .populate("courses", "name")
      .populate("course", "name")
      .lean();
    if (!s || !s.portalActive) return { error: unauthorized() };

    const list = s.courses?.length ? s.courses : s.course ? [s.course] : [];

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
        bio: s.bio || "",
        courseId: list[0] ? String(list[0]._id) : null,
        courseIds: list.map((c) => String(c._id)),
        courses: list.map((c) => ({ id: String(c._id), name: c.name })),
        courseName: list.map((c) => c.name).join(", "),
      },
    };
  } catch {
    return { error: unauthorized() };
  }
}