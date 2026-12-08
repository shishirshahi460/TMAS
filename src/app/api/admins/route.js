import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import { requireSuperAdmin } from "@/lib/auth";
import { cleanPermissions } from "@/lib/roles";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  try {
    await connectDB();
    const admins = await Teacher.find({ role: "admin" }).sort({ name: 1 }).lean();
    return NextResponse.json({
      success: true,
      data: JSON.parse(JSON.stringify(admins)),
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  try {
    const body = await request.json();
    await connectDB();
    const admin = await Teacher.create({
      name: body.name,
      email: body.email,
      password: body.password,
      role: "admin", // never "superadmin", whatever the request says
      permissions: cleanPermissions(body.permissions),
    });
    return NextResponse.json(
      { success: true, data: { _id: admin._id, email: admin.email } },
      { status: 201 }
    );
  } catch (e) {
    const msg = e.code === 11000 ? "A user with this email already exists" : e.message;
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}