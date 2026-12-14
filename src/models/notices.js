import mongoose from "mongoose";
import Notice from "@/models/Notice";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";

const AUDIENCES = ["students", "teachers", "admins", "everyone", "selected"];

// Validates a notice from the admin form. Returns { value } or { error }.
export async function parseNotice(body) {
  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  const audience = String(body.audience || "");

  if (title.length < 3 || title.length > 120) return { error: "Title must be 3 to 120 characters" };
  if (message.length < 1 || message.length > 2000) return { error: "Message must be 1 to 2000 characters" };
  if (!AUDIENCES.includes(audience)) return { error: "Choose who should receive this notice" };

  const value = {
    title,
    message,
    audience,
    allStudents: audience === "students" || audience === "everyone",
    allTeachers: audience === "teachers" || audience === "everyone",
    allAdmins: audience === "admins" || audience === "everyone",
    studentIds: [],
    staffIds: [],
  };

  if (audience === "selected") {
    const studentIds = [...new Set((body.studentIds || []).map(String))].filter((i) => mongoose.isValidObjectId(i));
    const staffIds = [...new Set((body.staffIds || []).map(String))].filter((i) => mongoose.isValidObjectId(i));
    if (studentIds.length + staffIds.length === 0) return { error: "Select at least one recipient" };

    const [s, t] = await Promise.all([
      Student.countDocuments({ _id: { $in: studentIds } }),
      Teacher.countDocuments({ _id: { $in: staffIds } }),
    ]);
    if (s !== studentIds.length || t !== staffIds.length) return { error: "Some recipients do not exist" };

    value.studentIds = studentIds;
    value.staffIds = staffIds;
  }
  return { value };
}

// Notices a staff member receives. Admin and Super Admin both have session.role "admin".
export function staffFilter(session) {
  const or = [{ staffIds: session.id }];
  if (session.role === "admin") or.push({ allAdmins: true });
  else or.push({ allTeachers: true });
  return { $or: or };
}

export function studentFilter(student) {
  return { $or: [{ allStudents: true }, { studentIds: student.id }] };
}

export async function inboxList(filter, userId, summary) {
  const unread = await Notice.countDocuments({ ...filter, readBy: { $ne: userId } });
  if (summary) return { unread };

  const list = await Notice.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .select("title message createdAt editedAt readBy")
    .lean();

  return {
    unread,
    data: list.map((n) => ({
      _id: String(n._id),
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
      editedAt: n.editedAt || null,
      read: (n.readBy || []).some((x) => String(x) === String(userId)),
    })),
  };
}

// body: { all: true } or { id }
export async function inboxMarkRead(filter, userId, body) {
  if (body.all) {
    await Notice.updateMany(
      { ...filter, readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } }
    );
    return true;
  }
  if (!mongoose.isValidObjectId(body.id)) return false;
  await Notice.updateOne({ _id: body.id, ...filter }, { $addToSet: { readBy: userId } });
  return true;
}