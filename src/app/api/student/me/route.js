import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/student-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error, student } = await requireStudent();
  if (error) return error;
  return NextResponse.json({ success: true, student });
}