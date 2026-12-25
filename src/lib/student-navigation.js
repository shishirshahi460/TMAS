import {
  LayoutDashboard,
  BarChart3,
  ClipboardCheck,
  User,
  CalendarClock,
  Send,
  FileBarChart,
  QrCode,
  Bell,
  FolderOpen,
} from "lucide-react";

export const sidebarNav = [
  { label: "Home", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "Dashboard", href: "/student/overview", icon: BarChart3 },
  { label: "Routine", href: "/student/routine", icon: CalendarClock },
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Scan QR", href: "/student/scan", icon: QrCode },
  { label: "Materials", href: "/student/materials", icon: FolderOpen },
  { label: "Notifications", href: "/student/notifications", icon: Bell },
  { label: "Request", href: "/student/requests", icon: Send },
  { label: "Report", href: "/student/report", icon: FileBarChart },
  { label: "Profile", href: "/student/profile", icon: User },
];

export const topNav = [
  { label: "Home", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
  { label: "Profile", href: "/student/profile", icon: User },
];