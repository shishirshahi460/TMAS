import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MAX_PHOTO_CHARS = 150_000;
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

// Updates ONLY the logged-in user's own name, photo and bio. There is no id in the request.
export async function PUT(request) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const update = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2 || name.length > 60) {
        return NextResponse.json({ success: false, error: "Name must be 2 to 60 characters" }, { status: 400 });
      }
      update.name = name;
    }

    if (body.bio !== undefined) {
      const bio = String(body.bio).trim();
      if (bio.length > 200) {
        return NextResponse.json({ success: false, error: "Bio can be at most 200 characters" }, { status: 400 });
      }
      update.bio = bio;
    }

    if (body.photo !== undefined) {
      const photo = String(body.photo);
      if (photo !== "" && (photo.length > MAX_PHOTO_CHARS || !PHOTO_RE.test(photo))) {
        return NextResponse.json(
          { success: false, error: "Invalid photo. Use a JPEG, PNG or WebP image under 5 MB." },
          { status: 400 }
        );
      }
      update.photo = photo;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ success: false, error: "Nothing to update" }, { status: 400 });
    }

    await connectDB();
    const user = await Teacher.findByIdAndUpdate(session.id, { $set: update }, { new: true, runValidators: true })
      .select("name photo bio")
      .lean();

    return NextResponse.json({
      success: true,
      user: { name: user.name, photo: user.photo || "", bio: user.bio || "" },
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}