import mongoose from "mongoose";
import Attendance from "@/models/Attendance";
import Course from "@/models/Course";
import { percentage } from "@/lib/attendance";

// Attendance of one student: per course, overall (all classes together)
// and the average of the course percentages.
export async function courseStats(student) {
  const sid = new mongoose.Types.ObjectId(student.id);
  const agg = await Attendance.aggregate([
    { $match: { student: sid } },
    { $group: { _id: { c: "$course", s: "$status" }, n: { $sum: 1 } } },
  ]);

  const counts = {};
  for (const g of agg) {
    const k = String(g._id.c);
    counts[k] = counts[k] || { present: 0, late: 0, absent: 0 };
    counts[k][g._id.s.toLowerCase()] = g.n;
  }

  const ids = [...new Set([...(student.courseIds || []), ...Object.keys(counts)])];
  const docs = await Course.find({ _id: { $in: ids } }).select("name").lean();
  const name = Object.fromEntries(docs.map((c) => [String(c._id), c.name]));

  const byCourse = ids
    .map((id) => {
      const c = counts[id] || { present: 0, late: 0, absent: 0 };
      const total = c.present + c.late + c.absent;
      return {
        courseId: id,
        name: name[id] || "Course",
        enrolled: (student.courseIds || []).includes(id),
        ...c,
        total,
        percent: percentage(c.present, c.late, total),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const sum = byCourse.reduce(
    (a, c) => ({ present: a.present + c.present, late: a.late + c.late, absent: a.absent + c.absent }),
    { present: 0, late: 0, absent: 0 }
  );
  const total = sum.present + sum.late + sum.absent;
  const withClasses = byCourse.filter((c) => c.total > 0);
  const averageOfCourses = withClasses.length
    ? Math.round((withClasses.reduce((n, c) => n + c.percent, 0) / withClasses.length) * 10) / 10
    : 0;

  return {
    byCourse,
    overall: { ...sum, total, percent: percentage(sum.present, sum.late, total) },
    averageOfCourses,
  };
}