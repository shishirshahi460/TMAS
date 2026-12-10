import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import "./Course";

const StudentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    lcid: {
      type: String,
      required: [true, "LCID is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, "Semester is required"],
      min: 1,
      max: 12,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course is required"],
    },
    faculty: {
      type: String,
      required: [true, "Faculty is required"],
      trim: true,
    },
    shift: {
      type: String,
      enum: ["Morning", "Day"],
      default: "Morning",
    },

    // ---- Student portal ----
    // Login ID is the LCID. Password is only ever set by an admin.
    password: { type: String, select: false },
    // true = the student can log in to the portal
    portalActive: { type: Boolean, default: false },
    // Small JPEG data URL (optional)
    photo: { type: String, default: "" },
  },
  { timestamps: true }
);

StudentSchema.index({ name: 1 });
StudentSchema.index({ course: 1, semester: 1 });
StudentSchema.index({ faculty: 1 });

// Hash the password whenever it is new or changed
StudentSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

StudentSchema.methods.comparePassword = function (plain) {
  if (!this.password) return false;
  return bcrypt.compare(plain, this.password);
};

export default mongoose.models.Student || mongoose.model("Student", StudentSchema);