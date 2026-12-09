import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MAX_PHOTO_CHARS = 150_000; // roughly 110 KB
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

// Updates ONLY the logged-in user's own profile. There is no id in the request,
// the target is always the verified session user, so nobody can edit another account.
export async function PUT(request) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const update = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2 || name.length > 60) {
        return NextResponse.json(
          { success: false, error: "Name must be 2 to 60 characters" },
          { status: 400 }
        );
      }
      update.name = name;
    }

    if (body.photo !== undefined) {
      const photo = String(body.photo);
      if (photo !== "") {
        if (photo.length > MAX_PHOTO_CHARS || !PHOTO_RE.test(photo)) {
          return NextResponse.json(
            { success: false, error: "Invalid photo. Use a JPEG, PNG or WebP image under 5 MB." },
            { status: 400 }
          );
        }
      }
      update.photo = photo; // empty string removes the photo
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { success: false, error: "Nothing to update" },
        { status: 400 }
      );
    }

    await connectDB();
    // Only name and photo are ever written. Role, email, permissions are untouched.
    const user = await Teacher.findByIdAndUpdate(
      session.id,
      { $set: update },
      { new: true, runValidators: true }
    )
      .select("name photo")
      .lean();

    return NextResponse.json({
      success: true,
      user: { name: user.name, photo: user.photo || "" },
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}