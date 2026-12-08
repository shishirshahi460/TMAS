import mongoose from "mongoose";
import "./Course";

const StudentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    lcid: {
      type: String,
      required: [true, "LCID is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, "Semester is required"],
      min: 1,
      max: 12,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course is required"],
    },
    faculty: {
      type: String,
      required: [true, "Faculty is required"],
      trim: true,
    },
    shift: {
      type: String,
      enum: ["Morning", "Day"],
      default: "Morning",
    },
  },
  { timestamps: true }
);

StudentSchema.index({ name: 1 });
StudentSchema.index({ course: 1, semester: 1 });
StudentSchema.index({ faculty: 1 });

export default mongoose.models.Student || mongoose.model("Student", StudentSchema);