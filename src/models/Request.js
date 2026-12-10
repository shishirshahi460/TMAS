import mongoose from "mongoose";
import "./Student";

const RequestSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    type: {
      type: String,
      enum: ["Leave", "Attendance correction", "Other"],
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    reply: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

RequestSchema.index({ student: 1, createdAt: -1 });
RequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Request || mongoose.model("Request", RequestSchema);