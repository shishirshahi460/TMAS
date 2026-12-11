import mongoose from "mongoose";
import "./Course";
import "./Session";

const RoutineSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    // 0 = Sunday ... 6 = Saturday
    day: { type: Number, required: true, min: 0, max: 6 },
    session: { type: mongoose.Schema.Types.ObjectId, ref: "Session", required: true },
    note: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

RoutineSchema.index({ course: 1, day: 1, session: 1 }, { unique: true });
RoutineSchema.index({ day: 1 });

export default mongoose.models.Routine || mongoose.model("Routine", RoutineSchema);