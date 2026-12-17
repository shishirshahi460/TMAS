"use client";

import ProfileView from "@/components/profile/ProfileView";

const config = {
  meUrl: "/api/auth/me",
  userKey: "user",
  extraUrl: "/api/courses",
  profileUrl: "/api/profile",
  passwordUrl: "/api/auth/password",
  minPassword: 6,
  event: "tmas:profile-updated",
  // Teachers: role plus assigned courses. Admin and Super Admin: the role label.
  getRoleLine: (user, courses) => {
    if (user.role === "admin") return user.roleLabel;
    const names = (courses || []).map((c) => c.name).join(", ");
    return names ? `Teacher | ${names}` : "Teacher";
  },
};

export default function StaffProfilePage() {
  return <ProfileView config={config} />;
}