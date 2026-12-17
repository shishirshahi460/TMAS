import mongoose from "mongoose";

const ClassExceptionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    session: { type: String, required: true },
    type: { type: String, enum: ["cancelled", "extra"], required: true },
    reason: { type: String, default: "", maxlength: 200, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
  },
  { timestamps: true }
);

ClassExceptionSchema.index({ course: 1, date: 1, session: 1, type: 1 }, { unique: true });
ClassExceptionSchema.index({ date: 1 });

export default mongoose.models.ClassException || mongoose.model("ClassException", ClassExceptionSchema);