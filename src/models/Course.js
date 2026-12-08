import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Course name is required"],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    description: { type: String, trim: true, default: "" },
    // Weekdays with class: 0 = Sunday ... 6 = Saturday. Empty = any day.
    scheduleDays: {
      type: [Number],
      default: [],
      validate: {
        validator: (arr) => arr.every((n) => Number.isInteger(n) && n >= 0 && n <= 6),
        message: "Invalid weekday",
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Course || mongoose.model("Course", CourseSchema);