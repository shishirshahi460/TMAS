import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import "./Course";

const StudentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Student name is required"], trim: true },
    lcid: {
      type: String,
      required: [true, "LCID is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    phone: { type: String, required: [true, "Phone number is required"], trim: true },
    semester: { type: Number, required: [true, "Semester is required"], min: 1, max: 12 },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: [true, "Course is required"] },
    faculty: { type: String, required: [true, "Faculty is required"], trim: true },

    // Derived from sessions (kept so older code and filters still work)
    shift: { type: String, enum: ["Morning", "Day"], default: "Morning" },
    // Names of the class sessions this student attends
    sessions: { type: [String], default: [] },

    // ---- Student portal ----
    password: { type: String, select: false },
    portalActive: { type: Boolean, default: false },
    photo: { type: String, default: "" },
  },
  { timestamps: true }
);

StudentSchema.index({ name: 1 });
StudentSchema.index({ course: 1, semester: 1 });
StudentSchema.index({ faculty: 1 });
StudentSchema.index({ sessions: 1 });

StudentSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

StudentSchema.methods.comparePassword = function (plain) {
  if (!this.password) return false;
  return bcrypt.compare(plain, this.password);
};

export default mongoose.models.Student || mongoose.model("Student", StudentSchema);