import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import Attendance from "@/models/Attendance";
import { requireSuperAdmin } from "@/lib/auth";
import { cleanPermissions } from "@/lib/roles";

const notFound = () =>
  NextResponse.json({ success: false, error: "Admin not found" }, { status: 404 });

export async function PUT(request, { params }) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    const body = await request.json();
    await connectDB();

    // Only role "admin" can be edited here; the Super Admin is never matched.
    const admin = await Teacher.findOne({ _id: id, role: "admin" }).select("+password");
    if (!admin) return notFound();

    admin.name = body.name;
    admin.email = body.email;
    admin.permissions = cleanPermissions(body.permissions);
    admin.isActive = body.isActive !== false;
    if (body.password) admin.password = body.password; // hashed by the model
    // role is never changed here

    await admin.save();
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e.code === 11000 ? "A user with this email already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return notFound();
    await connectDB();

    const admin = await Teacher.findOne({ _id: id, role: "admin" }).lean();
    if (!admin) return notFound();

    const recorded = await Attendance.countDocuments({ teacher: id });
    if (recorded > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `This admin recorded ${recorded} attendance entries. Deactivate the account instead of deleting it.`,
        },
        { status: 400 }
      );
    }

    await Teacher.deleteOne({ _id: id, role: "admin" });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}