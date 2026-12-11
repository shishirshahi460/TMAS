import Routine from "@/models/Routine";
import Course from "@/models/Course";

// Keeps Course.scheduleDays equal to the days that have routine entries.
// A course with no routine entries has no day restriction.
export async function syncCourseDays(courseId) {
  const days = await Routine.distinct("day", { course: courseId });
  await Course.findByIdAndUpdate(courseId, {
    $set: { scheduleDays: days.map(Number).sort((a, b) => a - b) },
  });
}