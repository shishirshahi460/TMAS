import mongoose from "mongoose";
import "./Student";
import "./Teacher";

const NoticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    audience: {
      type: String,
      enum: ["students", "teachers", "admins", "everyone", "selected"],
      required: true,
    },
    allStudents: { type: Boolean, default: false },
    allTeachers: { type: Boolean, default: false },
    allAdmins: { type: Boolean, default: false },
    studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    staffIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Teacher" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId }],
    editedAt: { type: Date },
  },
  { timestamps: true }
);

NoticeSchema.index({ createdAt: -1 });
NoticeSchema.index({ allStudents: 1, createdAt: -1 });
NoticeSchema.index({ studentIds: 1 });
NoticeSchema.index({ staffIds: 1 });

export default mongoose.models.Notice || mongoose.model("Notice", NoticeSchema);