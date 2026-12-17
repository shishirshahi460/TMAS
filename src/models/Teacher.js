import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import "./Course";
import { PERMISSION_KEYS } from "@/lib/roles";

const TeacherSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    // "superadmin" can only be set directly in the database, never through the API.
    role: {
      type: String,
      enum: ["superadmin", "admin", "teacher"],
      default: "teacher",
    },
    // Only used for role "admin"
    permissions: [{ type: String, enum: PERMISSION_KEYS }],
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    isActive: { type: Boolean, default: true },
    // Small JPEG data URL (resized in the browser, validated on the server)
    photo: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 200, trim: true },
  },
  { timestamps: true }
);

// Database-level guarantee: at most ONE superadmin can ever exist.
TeacherSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: "superadmin" },
    name: "single_superadmin",
  }
);

// Hash the password whenever it is new or changed
TeacherSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

TeacherSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

export default mongoose.models.Teacher || mongoose.model("Teacher", TeacherSchema);