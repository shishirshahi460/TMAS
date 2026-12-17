import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return error;
  return NextResponse.json({
    success: true,
    user: {
      id: session.id,
      name: session.name,
      email: session.email,
      photo: session.photo,
      bio: session.bio,
      role: session.role,
      isSuper: session.isSuper,
      roleLabel: session.roleLabel,
      can: session.can,
    },
  });
}