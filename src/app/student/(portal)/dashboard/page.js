"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
import AppGrid from "@/components/ui/AppGrid";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";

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
  const [home, setHome] = useState(null);

  useEffect(() => {
    fetch("/api/student/me").then((r) => r.json()).then((res) => res.success && setStudent(res.student)).catch(() => {});
    fetch("/api/student/home").then((r) => r.json()).then((res) => res.success && setHome(res)).catch(() => {});
  }, []);

  if (!student) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin mr-2" size={20} /> Loading...
      </div>
    );
  }

  const low = home && home.total >= 3 && home.percent < 75;

  return (
    <div>
      <Card className="mb-4">
        <CardBody className="flex items-center gap-4">
          <Avatar name={student.name} photo={student.photo} size={64} />
          <div className="flex-1 min-w-0">
            <p className="text-xl font-semibold text-neutral-800 truncate">Welcome, {student.name.split(" ")[0]}</p>
            <p className="text-sm text-neutral-500 truncate">{student.courseName || "Multimedia Production Department"}</p>
          </div>
          <div className="text-right shrink-0">
            <p className={cn("text-3xl font-semibold", low ? "text-danger" : "text-success")}>
              {home ? `${home.percent}%` : "-"}
            </p>
            <p className="text-xs text-neutral-500">Attendance</p>
          </div>
        </CardBody>
      </Card>

      <AppGrid items={gridItems} className="mb-4" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Today's classes" action={<Link href="/student/routine" className="text-sm font-medium text-brand hover:underline">Routine</Link>} />
          <CardBody>
            {!home ? (
              <div className="flex justify-center py-6 text-neutral-400"><Loader2 className="animate-spin" size={18} /></div>
            ) : home.today.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-6">No scheduled class today.</p>
            ) : (
              <ul className="space-y-2">
                {home.today.map((c) => (
                  <li key={c._id} className="rounded-lg bg-neutral-100 p-3 text-sm">
                    <p className="font-medium">{c.course}</p>
                    <p className="text-neutral-600">{c.session} | {c.time}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Latest notices" action={<Link href="/student/notifications" className="text-sm font-medium text-brand hover:underline">View all</Link>} />
          <CardBody>
            {!home ? (
              <div className="flex justify-center py-6 text-neutral-400"><Loader2 className="animate-spin" size={18} /></div>
            ) : home.notices.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-6">No notices yet.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {home.notices.map((n) => (
                  <li key={n._id} className="py-2.5 text-sm">
                    <p className={cn("truncate", n.read ? "font-medium" : "font-semibold")}>
                      {!n.read && <span className="inline-block w-2 h-2 rounded-full bg-brand mr-2 align-middle" />}
                      {n.title}
                    </p>
                    <p className="text-xs text-neutral-400">{new Date(n.createdAt).toLocaleDateString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}