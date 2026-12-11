import mongoose from "mongoose";
import "./Course";
import "./Teacher";

const QrSessionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (Nepal time)
    session: { type: String, required: true },
    // Secret used to sign the rotating token. Never sent to anyone.
    secret: { type: String, required: true, select: false },
    startedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    lateAfterMin: { type: Number, default: 15 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

QrSessionSchema.index({ course: 1, date: 1, session: 1, active: 1 });

export default mongoose.models.QrSession || mongoose.model("QrSession", QrSessionSchema);