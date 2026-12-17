import mongoose from "mongoose";

const ClassRunSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    date: { type: String, required: true },
    session: { type: String, required: true },
  },
  { timestamps: true }
);

ClassRunSchema.index({ course: 1, date: 1, session: 1 }, { unique: true });

export default mongoose.models.ClassRun || mongoose.model("ClassRun", ClassRunSchema);