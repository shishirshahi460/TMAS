import mongoose from "mongoose";
import "./Student";
import "./Course";
import "./Teacher";

const AttendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: true,
    },
    // Stored as "YYYY-MM-DD" to avoid timezone problems
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    // Identifies the class within that day, e.g. "Session 1"
    session: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Present", "Absent", "Late"],
      required: true,
    },
    // How the record was created
    source: {
      type: String,
      enum: ["manual", "qr"],
      default: "manual",
    },
  },
  { timestamps: true }
);

// One record per student per class session (prevents duplicates)
AttendanceSchema.index(
  { student: 1, course: 1, date: 1, session: 1 },
  { unique: true }
);
AttendanceSchema.index({ course: 1, date: 1, session: 1 });
AttendanceSchema.index({ date: 1 });
AttendanceSchema.index({ teacher: 1 });

export default mongoose.models.Attendance ||
  mongoose.model("Attendance", AttendanceSchema);