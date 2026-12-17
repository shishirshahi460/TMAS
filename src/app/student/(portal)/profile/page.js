"use client";

import ProfileView from "@/components/profile/ProfileView";

const config = {
  meUrl: "/api/student/me",
  userKey: "student",
  profileUrl: "/api/student/profile",
  passwordUrl: "/api/student/password",
  minPassword: 8,
  event: "tmas:student-updated",
  getRoleLine: (user) => `LCID: ${user.lcid}`,
};

export default function StudentProfilePage() {
  return <ProfileView config={config} />;
}