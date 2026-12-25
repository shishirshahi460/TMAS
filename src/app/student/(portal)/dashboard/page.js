"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  ClipboardCheck,
  User,
  KeyRound,
  Send,
  FileBarChart,
  BarChart3,
  QrCode,
  CalendarClock,
  Bell,
  FolderOpen,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import AppGrid from "@/components/ui/AppGrid";

const gridItems = [
  { label: "Dashboard", href: "/student/overview", icon: BarChart3 },
  { label: "Routine", href: "/student/routine", icon: CalendarClock },
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Scan QR", href: "/student/scan", icon: QrCode },
  { label: "Materials", href: "/student/materials", icon: FolderOpen },
  { label: "Notifications", href: "/student/notifications", icon: Bell },
  { label: "Request", href: "/student/requests", icon: Send },
  { label: "Report", href: "/student/report", icon: FileBarChart },
  { label: "Profile", href: "/student/profile", icon: User },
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
      <div className="flex items-center justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin mr-2" size={20} /> Loading...
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Welcome, ${student.name.split(" ")[0]}`}
        description={student.courseName || "Multimedia Production Department"}
      />
      <AppGrid items={gridItems} />
    </div>
  );
}