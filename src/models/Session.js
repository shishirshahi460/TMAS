import mongoose from "mongoose";

const SessionSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Session name is required"], trim: true, unique: true },
    time: { type: String, required: [true, "Time is required"], trim: true },
    shift: { type: String, enum: ["Morning", "Day"], required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Session || mongoose.model("Session", SessionSchema);