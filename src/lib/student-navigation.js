import {
  LayoutDashboard,
  BarChart3,
  ClipboardCheck,
  User,
  CalendarClock,
  Send,
  FileBarChart,
  QrCode,
} from "lucide-react";

// Left sidebar. Routine is shown but inactive until it is built.
export const sidebarNav = [
  { label: "Home", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "Dashboard", href: "/student/overview", icon: BarChart3 },
  { label: "Routine", href: "/student/routine", icon: CalendarClock, disabled: true },
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Scan QR", href: "/student/scan", icon: QrCode },
  { label: "Request", href: "/student/requests", icon: Send },
  { label: "Report", href: "/student/report", icon: FileBarChart },
  { label: "Profile", href: "/student/profile", icon: User },
];

// Top navigation bar (desktop) and bottom bar (mobile). No Logout here.
export const topNav = [
  { label: "Home", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Profile", href: "/student/profile", icon: User },
];