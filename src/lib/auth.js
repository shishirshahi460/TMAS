import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import Teacher from "@/models/Teacher";
import { permissionMap, roleLabel } from "@/lib/roles";

export const COOKIE_NAME = "tmas_token";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined in .env.local");
  return new TextEncoder().encode(secret);
}

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

// Raw token payload (only proves the cookie is valid, not the current role)
export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

const unauthorized = () =>
  Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
const forbidden = (msg) =>
  Response.json({ success: false, error: msg }, { status: 403 });

// Verifies the cookie AND re-reads the user from the database, so a demoted
// or deactivated account loses access immediately.
export async function requireAuth() {
  const payload = await getSession();
  if (!payload) return { error: unauthorized() };

  try {
    await connectDB();
    const u = await Teacher.findById(payload.id)
    .select("name email role isActive permissions photo bio")
      .lean();
    if (!u || !u.isActive) return { error: unauthorized() };

    const isSuper = u.role === "superadmin";
    const isAdmin = isSuper || u.role === "admin";

    return {
      session: {
        id: String(u._id),
        name: u.name,
        email: u.email,
        photo: u.photo || "",
        bio: u.bio || "",
        role: isAdmin ? "admin" : "teacher", // access level used across the app
        isSuper,
        roleLabel: roleLabel(u.role),
        can: permissionMap(u),
      },
    };
  } catch {
    return { error: unauthorized() };
  }
}

// Admin or Super Admin. Pass a permission key to require that permission too.
export async function requireAdmin(permission) {
  const result = await requireAuth();
  if (result.error) return result;
  if (result.session.role !== "admin") {
    return { error: forbidden("Forbidden: admin only") };
  }
  if (permission && !result.session.can[permission]) {
    return { error: forbidden("Forbidden: you do not have permission for this action") };
  }
  return result;
}

// Super Admin only
export async function requireSuperAdmin() {
  const result = await requireAuth();
  if (result.error) return result;
  if (!result.session.isSuper) {
    return { error: forbidden("Forbidden: Super Admin only") };
  }
  return result;
}