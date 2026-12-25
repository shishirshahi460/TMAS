import Teacher from "@/models/Teacher";

export const MAX_BYTES = 4 * 1024 * 1024;
export const CATEGORIES = ["Notes", "Slides", "Assignment", "Other"];

const ALLOWED = ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "webp", "zip"];

export function extOf(name) {
  const i = String(name).lastIndexOf(".");
  return i < 0 ? "" : String(name).slice(i + 1).toLowerCase();
}

export function isAllowed(name) {
  return ALLOWED.includes(extOf(name));
}

export function safeName(name) {
  return String(name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
}

// Admin: any course. Teacher: assigned courses only.
export async function canManageCourse(session, courseId) {
  if (session.role === "admin") return true;
  const t = await Teacher.findById(session.id).lean();
  return (t?.courses || []).map(String).includes(String(courseId));
}

export function downloadResponse(upstream, material) {
  const encoded = encodeURIComponent(material.fileName);
  return new Response(upstream.body, {
    headers: {
      "Content-Type": material.fileType || "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encoded}`,
      "Cache-Control": "private, no-store",
    },
  });
}