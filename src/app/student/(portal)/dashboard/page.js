"use client";

import { useEffect, useState } from "react";
import { Loader2, ClipboardCheck, User, KeyRound, Send, FileBarChart } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import AppGrid from "@/components/ui/AppGrid";

// Courses, Materials and Notifications get added here in the next phases.
const gridItems = [
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Request", href: "/student/requests", icon: Send },
  { label: "Report", href: "/student/report", icon: FileBarChart },
  { label: "My Profile", href: "/student/profile", icon: User },
  { label: "Change Password", href: "/student/profile", icon: KeyRound },
];

export default function StudentHomePage() {
  const [student, setStudent] = useState(null);

  useEffect(() => {
    fetch("/api/student/me")
      .then((r) => r.json())
      .then((res) => res.success && setStudent(res.student))
      .catch(() => {});
  }, []);

  if (!student) {
    return (
      <div className="flex justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Welcome, ${student.name.split(" ")[0]}`}
        description={`${student.courseName || "Student Portal"}`}
      />
      <AppGrid items={gridItems} />
    </div>
  );
}