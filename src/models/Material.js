import mongoose from "mongoose";
import "./Course";
import "./Teacher";

const MaterialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: ["Notes", "Slides", "Assignment", "Other"], default: "Notes" },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
    // Storage address. Never sent to the browser; downloads go through the server.
    url: { type: String, required: true, select: false },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
  },
  { timestamps: true }
);

MaterialSchema.index({ course: 1, createdAt: -1 });

export default mongoose.models.Material || mongoose.model("Material", MaterialSchema);